import 'dotenv/config';
import { GoogleGenAI } from '@google/genai';
import crypto from 'crypto';
import express, { type NextFunction, type Request, type Response } from 'express';
import fs from 'fs';
import path from 'path';
import {
  APPROVAL_OPTIONS,
  ENQUIRY_STATUSES,
  PAYMENT_OPTIONS,
  PROPERTY_CATEGORIES,
  type ApprovalOption,
  type EnquiryRecord,
  type EnquiryStatus,
  type LocationItem,
  type PaymentOption,
  type PaymentSubmission,
  type PropertyCategory,
  type PropertyItem,
} from './src/types.ts';
import {
  RECEIPTS_DIR,
  UPLOADS_DIR,
  detectImageExtension,
  hashPassword,
  isSafeHttpUrl,
  isValidImageUrl,
  readDatabase,
  resolveSafeChildPath,
  verifyEnvPasscode,
  verifyPassword,
  writeDatabase,
} from './server/store.ts';

const PORT = Number(process.env.PORT) || 3000;
const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1);

// Basic security headers compatible with AI Studio iframe & external fonts/maps/YouTube
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=(self)');
  next();
});

// Generous body limit exclusively for validated base64 image uploads (max ~4MB binary)
app.use(express.json({ limit: '7mb' }));

// Sliding-window in-memory rate limiter
const rateBuckets = new Map<string, number[]>();
function createRateLimiter(windowMs: number, maxRequests: number) {
  return (req: Request, res: Response, next: NextFunction) => {
    const ip = String(req.ip || req.socket.remoteAddress || 'unknown');
    const key = `${req.path}:${ip}`;
    const now = Date.now();
    const hits = (rateBuckets.get(key) || []).filter((ts) => now - ts < windowMs);
    if (hits.length >= maxRequests) {
      res.status(429).json({ error: 'Too many requests. Please wait a moment and try again.' });
      return;
    }
    hits.push(now);
    rateBuckets.set(key, hits);
    next();
  };
}

// In-memory admin sessions (Authorization: Bearer <token>)
const SESSION_TTL_MS = 12 * 60 * 60 * 1000;
const sessions = new Map<string, number>();

function issueSessionToken(): string {
  const token = crypto.randomBytes(32).toString('hex');
  sessions.set(token, Date.now() + SESSION_TTL_MS);
  return token;
}

function getBearerToken(req: Request): string | null {
  const header = req.headers.authorization || '';
  if (!header.startsWith('Bearer ')) return null;
  const token = header.slice(7).trim();
  return token || null;
}

function requireAdmin(req: Request, res: Response, next: NextFunction) {
  const token = getBearerToken(req);
  if (!token) {
    res.status(401).json({ error: 'Admin authentication required.' });
    return;
  }
  const expiresAt = sessions.get(token);
  if (!expiresAt || expiresAt < Date.now()) {
    sessions.delete(token);
    res.status(401).json({ error: 'Session expired. Please sign in again.' });
    return;
  }
  // Extend active session slightly
  sessions.set(token, Date.now() + SESSION_TTL_MS);
  next();
}

function cleanString(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLen);
}

function cleanPhone(value: unknown): string {
  const raw = cleanString(value, 24).replace(/[^\d+\s-]/g, '');
  return raw;
}

function isValidIndianPhone(value: string): boolean {
  const digits = value.replace(/\D/g, '');
  return digits.length >= 10 && digits.length <= 15;
}

function isValidEmail(value: string): boolean {
  if (!value) return true;
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value) && value.length <= 120;
}

function csvEscape(cell: string): string {
  let text = String(cell ?? '');
  // Neutralize spreadsheet formula injection
  if (/^[=+\-@\t\r]/.test(text)) {
    text = `'${text}`;
  }
  return `"${text.replace(/"/g, '""')}"`;
}

// Serve admin-uploaded gallery images safely
app.use('/uploads', express.static(UPLOADS_DIR, { maxAge: '7d', dotfiles: 'deny' }));

// Health check
app.get('/api/health', (_req, res) => {
  res.json({ ok: true });
});

// Public bootstrap (strictly public catalog & settings; zero customer data or admin hashes)
app.get('/api/public/bootstrap', (_req, res) => {
  const db = readDatabase();
  res.json({
    locations: db.locations.filter((l) => l.active),
    properties: db.properties,
    categoryPlans: db.categoryPlans,
    settings: db.settings,
  });
});

// Submit client enquiry (public, validated, rate-limited, honeypot spam protection)
app.post('/api/enquiries', createRateLimiter(10 * 60 * 1000, 10), (req, res) => {
  const body = req.body ?? {};
  // Honeypot field check
  if (typeof body.companyWebsite === 'string' && body.companyWebsite.trim().length > 0) {
    res.status(200).json({ ok: true, id: `DB-${Date.now().toString(36).toUpperCase()}` });
    return;
  }

  const fullName = cleanString(body.fullName, 100);
  const mobile = cleanPhone(body.mobile);
  const whatsapp = cleanPhone(body.whatsapp) || mobile;
  const email = cleanString(body.email, 120);
  const location = cleanString(body.location, 120);
  const propertyType = cleanString(body.propertyType, 80);
  const plotSize = cleanString(body.plotSize, 80);
  const budget = cleanString(body.budget, 80);
  const paymentPreference = cleanString(body.paymentPreference, 80);
  const siteVisit = cleanString(body.siteVisit, 60);
  const message = cleanString(body.message, 1200);
  const consentGiven = body.consentGiven === true;

  const rawApprovals = Array.isArray(body.approvalPreferences) ? body.approvalPreferences : [];
  const approvalPreferences = rawApprovals
    .filter((item: unknown): item is string => typeof item === 'string')
    .map((item: string) => item.trim().slice(0, 60))
    .slice(0, 10);

  if (fullName.length < 2) {
    res.status(400).json({ error: 'Please enter your full name.' });
    return;
  }
  if (!isValidIndianPhone(mobile)) {
    res.status(400).json({ error: 'Please enter a valid 10-digit mobile number.' });
    return;
  }
  if (!isValidEmail(email)) {
    res.status(400).json({ error: 'Please enter a valid email address.' });
    return;
  }
  if (!consentGiven) {
    res.status(400).json({ error: 'Please accept the contact consent and Privacy Policy to proceed.' });
    return;
  }

  const db = readDatabase();
  const record: EnquiryRecord = {
    id: `DB-${crypto.randomBytes(3).toString('hex').toUpperCase()}`,
    fullName,
    mobile,
    whatsapp,
    email,
    location: location || 'Open to suggestions',
    propertyType: propertyType || 'Residential Plots',
    plotSize: plotSize || 'To be discussed',
    budget: budget || 'To be discussed',
    approvalPreferences,
    paymentPreference: paymentPreference || 'Self Payment',
    siteVisit: siteVisit || 'Flexible',
    message,
    consentGiven: true,
    status: 'New',
    adminNotes: '',
    createdAt: new Date().toISOString(),
  };

  db.enquiries.unshift(record);
  if (db.enquiries.length > 2000) db.enquiries.length = 2000;
  writeDatabase(db);

  res.status(201).json({
    ok: true,
    id: record.id,
    createdAt: record.createdAt,
  });
});

// Submit token payment reference + optional screenshot (stored privately, NEVER auto-verified)
app.post('/api/payments', createRateLimiter(10 * 60 * 1000, 8), (req, res) => {
  const body = req.body ?? {};
  if (typeof body.companyWebsite === 'string' && body.companyWebsite.trim().length > 0) {
    res.status(200).json({ ok: true, id: `PAY-${Date.now().toString(36).toUpperCase()}` });
    return;
  }

  const payerName = cleanString(body.payerName, 100);
  const mobile = cleanPhone(body.mobile);
  const amount = cleanString(body.amount, 40);
  const utrReference = cleanString(body.utrReference, 80);
  const propertyInterest = cleanString(body.propertyInterest, 140);
  const notes = cleanString(body.notes, 600);

  if (payerName.length < 2) {
    res.status(400).json({ error: 'Please enter the payer name.' });
    return;
  }
  if (!isValidIndianPhone(mobile)) {
    res.status(400).json({ error: 'Please enter a valid mobile number.' });
    return;
  }
  if (utrReference.length < 6) {
    res.status(400).json({ error: 'Please enter a valid UPI / UTR transaction reference.' });
    return;
  }

  let receiptFileName: string | undefined;
  let receiptMime: string | undefined;

  if (typeof body.screenshotDataUrl === 'string' && body.screenshotDataUrl.length > 0) {
    const match = /^data:image\/(jpeg|jpg|png|webp);base64,([A-Za-z0-9+/=]+)$/.exec(body.screenshotDataUrl);
    if (!match) {
      res.status(400).json({ error: 'Receipt screenshot must be a valid JPEG, PNG, or WebP image.' });
      return;
    }
    const buf = Buffer.from(match[2], 'base64');
    if (buf.length > 4 * 1024 * 1024) {
      res.status(400).json({ error: 'Receipt screenshot must be smaller than 4 MB.' });
      return;
    }
    const detected = detectImageExtension(buf);
    if (!detected) {
      res.status(400).json({ error: 'Uploaded file does not match a valid image format.' });
      return;
    }
    const safeName = `receipt-${crypto.randomUUID()}${detected.ext}`;
    const targetPath = resolveSafeChildPath(RECEIPTS_DIR, safeName);
    if (!targetPath) {
      res.status(400).json({ error: 'Invalid upload destination.' });
      return;
    }
    fs.writeFileSync(targetPath, buf);
    receiptFileName = safeName;
    receiptMime = detected.mime;
  }

  const db = readDatabase();
  const payment: PaymentSubmission = {
    id: `PAY-${crypto.randomBytes(3).toString('hex').toUpperCase()}`,
    payerName,
    mobile,
    amount: amount || 'Not specified',
    utrReference,
    propertyInterest: propertyInterest || 'General Booking Token',
    notes,
    hasReceipt: Boolean(receiptFileName),
    receiptFileName,
    receiptMime,
    verificationStatus: 'Pending Verification',
    adminRemarks: '',
    createdAt: new Date().toISOString(),
  };

  db.payments.unshift(payment);
  if (db.payments.length > 1000) db.payments.length = 1000;
  writeDatabase(db);

  res.status(201).json({
    ok: true,
    id: payment.id,
    verificationStatus: payment.verificationStatus,
  });
});

// AI Property Assistant (grounded strictly in live verified database snapshot)
app.post('/api/assistant', createRateLimiter(5 * 60 * 1000, 18), async (req, res) => {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    res.status(503).json({
      error: 'The AI Property Assistant is not configured right now. Please add GEMINI_API_KEY in Settings > Secrets, or reach our advisors on WhatsApp at 9718087042.',
    });
    return;
  }

  const body = req.body ?? {};
  const userMessage = cleanString(body.message, 900);
  if (!userMessage) {
    res.status(400).json({ error: 'Please type a question about properties, locations, or pricing.' });
    return;
  }

  const rawHistory = Array.isArray(body.history) ? body.history : [];
  const history = rawHistory
    .slice(-8)
    .filter(
      (m: unknown): m is { role: 'user' | 'assistant'; text: string } =>
        Boolean(m) &&
        typeof m === 'object' &&
        ((m as { role?: string }).role === 'user' || (m as { role?: string }).role === 'assistant') &&
        typeof (m as { text?: string }).text === 'string'
    )
    .map((m: { role: 'user' | 'assistant'; text: string }) => ({
      role: m.role,
      text: m.text.trim().slice(0, 600),
    }));

  const db = readDatabase();
  const contextSnapshot = {
    brand: db.settings.brandName,
    tagline: db.settings.tagline,
    contact: {
      primaryPhone: db.settings.primaryPhone,
      secondaryPhone: db.settings.secondaryPhone,
      email: db.settings.email,
      address: db.settings.address,
    },
    locations: db.locations.filter((l) => l.active).map((l) => ({
      name: l.name,
      region: l.region,
      highlight: l.highlight,
    })),
    categoryPlans: db.categoryPlans.map((c) => ({
      category: c.category,
      startingPrice: c.startingPriceLabel,
      indicativeMinBookingPercent: `${c.minBookingPercent}%`,
      sizeNote: c.sizeNote,
    })),
    listings: db.properties.map((p) => ({
      title: p.title,
      category: p.category,
      location: p.locationName,
      price: p.priceLabel,
      size: p.sizeSummary,
      indicativeBookingPercent: `${p.bookingPercent}%`,
      paymentOptions: p.paymentOptions,
      availability: p.availability,
      documentsVerifiedByAdmin: p.documentsVerified,
      verifiedApprovals: p.documentsVerified ? p.approvals : [],
    })),
    legalCategoriesAvailableForFiltering: APPROVAL_OPTIONS,
    paymentOptionsAvailable: PAYMENT_OPTIONS,
  };

  const systemInstruction = [
    'You are the official DOOR BELL Property Advisory Assistant.',
    'Answer concisely, professionally, and helpfully in plain English (max ~150 words unless a comparison is requested).',
    'STRICT GROUNDING RULES:',
    '1. Use ONLY the verified database snapshot provided below. Never invent prices, inventory counts, appreciation percentages, or specific project names not present in the snapshot.',
    '2. NEVER state or imply that a property has RERA, 80C, Section 143, Authority, Freehold, or Abadi approval UNLESS "documentsVerifiedByAdmin" is true AND the approval appears in "verifiedApprovals" for that exact listing. If documentsVerifiedByAdmin is false, state clearly that legal approvals are confirmed per individual plot/project after document review with the Door Bell team.',
    '3. Treat booking percentages as indicative terms subject to individual project confirmation.',
    '4. Never ask for or accept UPI PINs, OTPs, or banking passwords.',
    '5. When users want to book, request a callback, or schedule a site visit, direct them to the Enquiry Form on the page or direct contacts (9718087042 / 8800997305).',
    '',
    'VERIFIED DOOR BELL DATABASE SNAPSHOT:',
    JSON.stringify(contextSnapshot),
  ].join('\n');

  const conversationInput = history.length > 0
    ? [
        ...history.map((h: { role: 'user' | 'assistant'; text: string }) =>
          h.role === 'user'
            ? { type: 'user_input' as const, content: [{ type: 'text' as const, text: h.text }] }
            : { type: 'model_output' as const, content: [{ type: 'text' as const, text: h.text }] }
        ),
        { type: 'user_input' as const, content: [{ type: 'text' as const, text: userMessage }] },
      ]
    : userMessage;

  try {
    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      input: conversationInput,
      system_instruction: systemInstruction,
      generation_config: { thinking_level: 'low' },
      store: false,
    });

    const reply = interaction.output_text?.trim();
    if (!reply) {
      res.status(502).json({ error: 'Assistant returned an empty response. Please try rephrasing your question.' });
      return;
    }

    res.json({ reply });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Unable to reach AI assistant service.';
    console.error('Assistant API error:', msg);
    const isQuota = msg.includes('429') || msg.includes('RESOURCE_EXHAUSTED');
    res.status(isQuota ? 429 : 502).json({
      error: isQuota
        ? 'The AI assistant is temporarily busy. Please try again shortly or call 9718087042.'
        : 'Unable to respond right now. Please try again or contact our team on WhatsApp.',
    });
  }
});

// ========================
// ADMIN AUTHENTICATION API
// ========================

app.get('/api/admin/status', (req, res) => {
  const db = readDatabase();
  const envConfigured = Boolean(process.env.ADMIN_PASSCODE && process.env.ADMIN_PASSCODE.trim().length > 0);
  const setupComplete = envConfigured || Boolean(db.adminAuth);
  const token = getBearerToken(req);
  const expiresAt = token ? sessions.get(token) : undefined;
  const authenticated = Boolean(expiresAt && expiresAt > Date.now());
  res.json({
    setupComplete,
    envOverride: envConfigured,
    authenticated,
  });
});

app.post('/api/admin/setup', createRateLimiter(10 * 60 * 1000, 6), (req, res) => {
  const envPasscode = process.env.ADMIN_PASSCODE?.trim();
  if (envPasscode) {
    res.status(409).json({ error: 'Admin passcode is managed via server environment configuration.' });
    return;
  }
  const db = readDatabase();
  if (db.adminAuth) {
    res.status(409).json({ error: 'Admin account has already been configured. Please sign in.' });
    return;
  }
  const password = cleanString(req.body?.password, 128);
  if (password.length < 8) {
    res.status(400).json({ error: 'Please choose an admin password of at least 8 characters.' });
    return;
  }
  db.adminAuth = {
    ...hashPassword(password),
    createdAt: new Date().toISOString(),
  };
  writeDatabase(db);
  const token = issueSessionToken();
  res.status(201).json({ ok: true, token });
});

app.post('/api/admin/login', createRateLimiter(10 * 60 * 1000, 12), (req, res) => {
  const password = cleanString(req.body?.password, 128);
  if (!password) {
    res.status(400).json({ error: 'Please enter the admin password.' });
    return;
  }
  const envPasscode = process.env.ADMIN_PASSCODE?.trim();
  if (envPasscode) {
    if (!verifyEnvPasscode(password, envPasscode)) {
      res.status(401).json({ error: 'Invalid admin password.' });
      return;
    }
    res.json({ ok: true, token: issueSessionToken() });
    return;
  }

  const db = readDatabase();
  if (!db.adminAuth) {
    res.status(400).json({ error: 'Admin setup is not complete yet. Create an admin password first.' });
    return;
  }
  if (!verifyPassword(password, db.adminAuth)) {
    res.status(401).json({ error: 'Invalid admin password.' });
    return;
  }
  res.json({ ok: true, token: issueSessionToken() });
});

app.post('/api/admin/logout', (req, res) => {
  const token = getBearerToken(req);
  if (token) sessions.delete(token);
  res.json({ ok: true });
});

// ========================
// PROTECTED ADMIN DATA API
// ========================

app.get('/api/admin/dashboard', requireAdmin, (_req, res) => {
  const db = readDatabase();
  res.json({
    locations: db.locations,
    properties: db.properties,
    categoryPlans: db.categoryPlans,
    settings: db.settings,
    enquiries: db.enquiries,
    payments: db.payments.map(({ receiptFileName: _rf, receiptMime: _rm, ...rest }) => rest),
  });
});

// Admin image upload for property galleries
app.post('/api/admin/upload-image', requireAdmin, (req, res) => {
  const dataUrl = typeof req.body?.dataUrl === 'string' ? req.body.dataUrl : '';
  const match = /^data:image\/(jpeg|jpg|png|webp);base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl);
  if (!match) {
    res.status(400).json({ error: 'Please upload a valid JPEG, PNG, or WebP image.' });
    return;
  }
  const buf = Buffer.from(match[2], 'base64');
  if (buf.length > 4 * 1024 * 1024) {
    res.status(400).json({ error: 'Image must be smaller than 4 MB.' });
    return;
  }
  const detected = detectImageExtension(buf);
  if (!detected) {
    res.status(400).json({ error: 'Uploaded file does not match a valid image signature.' });
    return;
  }
  const fileName = `prop-${crypto.randomUUID()}${detected.ext}`;
  const targetPath = resolveSafeChildPath(UPLOADS_DIR, fileName);
  if (!targetPath) {
    res.status(400).json({ error: 'Invalid upload path.' });
    return;
  }
  fs.writeFileSync(targetPath, buf);
  res.status(201).json({ ok: true, url: `/uploads/${fileName}` });
});

// Admin Properties CRUD
app.post('/api/admin/properties', requireAdmin, (req, res) => {
  const body = req.body ?? {};
  const title = cleanString(body.title, 120);
  const category = cleanString(body.category, 60) as PropertyCategory;
  const locationId = cleanString(body.locationId, 80);
  const priceLabel = cleanString(body.priceLabel, 80);
  const sizeSummary = cleanString(body.sizeSummary, 100);
  const description = cleanString(body.description, 1500);
  const imageUrl = cleanString(body.imageUrl, 400);
  const minPriceLakhs = Math.max(0, Number(body.minPriceLakhs) || 0);
  const bookingPercent = Math.min(100, Math.max(0, Number(body.bookingPercent) || 30));
  const documentsVerified = body.documentsVerified === true;
  const featured = body.featured === true;
  const availability =
    body.availability === 'Limited Inventory' || body.availability === 'Upcoming'
      ? body.availability
      : 'Available';

  const approvals = (Array.isArray(body.approvals) ? body.approvals : []).filter(
    (a: unknown): a is ApprovalOption =>
      typeof a === 'string' && APPROVAL_OPTIONS.includes(a as ApprovalOption)
  );
  const paymentOptions = (Array.isArray(body.paymentOptions) ? body.paymentOptions : []).filter(
    (p: unknown): p is PaymentOption =>
      typeof p === 'string' && PAYMENT_OPTIONS.includes(p as PaymentOption)
  );
  const galleryRaw = Array.isArray(body.gallery) ? body.gallery : [];
  const gallery = galleryRaw
    .filter((u: unknown): u is string => typeof u === 'string' && isValidImageUrl(u))
    .slice(0, 12);

  if (!title || !PROPERTY_CATEGORIES.includes(category) || !priceLabel) {
    res.status(400).json({ error: 'Title, valid category, and starting price are required.' });
    return;
  }
  if (imageUrl && !isValidImageUrl(imageUrl)) {
    res.status(400).json({ error: 'Image URL must be an uploaded asset or valid http/https link.' });
    return;
  }

  const db = readDatabase();
  const loc = db.locations.find((l) => l.id === locationId);
  const safeImage = imageUrl || '/src/assets/images/cat_residential_plots_1797956354857.jpg';

  const property: PropertyItem = {
    id: `prop-${crypto.randomBytes(4).toString('hex')}`,
    title,
    category,
    locationId: loc ? loc.id : locationId || 'greater-noida',
    locationName: loc ? loc.name : cleanString(body.locationName, 80) || 'Greater Noida',
    priceLabel,
    minPriceLakhs,
    sizeSummary: sizeSummary || 'On Request',
    bookingPercent,
    description: description || 'Contact Door Bell advisory for complete site details and walkthrough.',
    imageUrl: safeImage,
    gallery: gallery.length > 0 ? gallery : [safeImage],
    // Never mark approvals active unless documentsVerified is explicitly checked by admin
    approvals: documentsVerified ? approvals : [],
    documentsVerified,
    paymentOptions: paymentOptions.length > 0 ? paymentOptions : ['Self Payment'],
    featured,
    availability,
    createdAt: new Date().toISOString(),
  };

  db.properties.unshift(property);
  writeDatabase(db);
  res.status(201).json({ ok: true, property });
});

app.put('/api/admin/properties/:id', requireAdmin, (req, res) => {
  const db = readDatabase();
  const idx = db.properties.findIndex((p) => p.id === req.params.id);
  if (idx === -1) {
    res.status(404).json({ error: 'Property not found.' });
    return;
  }
  const existing = db.properties[idx];
  const body = req.body ?? {};
  const category = (cleanString(body.category, 60) || existing.category) as PropertyCategory;
  if (!PROPERTY_CATEGORIES.includes(category)) {
    res.status(400).json({ error: 'Invalid property category.' });
    return;
  }
  const imageUrl = cleanString(body.imageUrl, 400) || existing.imageUrl;
  if (!isValidImageUrl(imageUrl)) {
    res.status(400).json({ error: 'Image URL must be an uploaded asset or valid http/https link.' });
    return;
  }
  const locationId = cleanString(body.locationId, 80) || existing.locationId;
  const loc = db.locations.find((l) => l.id === locationId);
  const documentsVerified =
    typeof body.documentsVerified === 'boolean' ? body.documentsVerified : existing.documentsVerified;
  const approvals = Array.isArray(body.approvals)
    ? body.approvals.filter(
        (a: unknown): a is ApprovalOption =>
          typeof a === 'string' && APPROVAL_OPTIONS.includes(a as ApprovalOption)
      )
    : existing.approvals;
  const paymentOptions = Array.isArray(body.paymentOptions)
    ? body.paymentOptions.filter(
        (p: unknown): p is PaymentOption =>
          typeof p === 'string' && PAYMENT_OPTIONS.includes(p as PaymentOption)
      )
    : existing.paymentOptions;
  const gallery = Array.isArray(body.gallery)
    ? body.gallery
        .filter((u: unknown): u is string => typeof u === 'string' && isValidImageUrl(u))
        .slice(0, 12)
    : existing.gallery;

  const updated: PropertyItem = {
    ...existing,
    title: cleanString(body.title, 120) || existing.title,
    category,
    locationId,
    locationName: loc ? loc.name : cleanString(body.locationName, 80) || existing.locationName,
    priceLabel: cleanString(body.priceLabel, 80) || existing.priceLabel,
    minPriceLakhs:
      body.minPriceLakhs !== undefined ? Math.max(0, Number(body.minPriceLakhs) || 0) : existing.minPriceLakhs,
    sizeSummary: cleanString(body.sizeSummary, 100) || existing.sizeSummary,
    bookingPercent:
      body.bookingPercent !== undefined
        ? Math.min(100, Math.max(0, Number(body.bookingPercent) || 0))
        : existing.bookingPercent,
    description: body.description !== undefined ? cleanString(body.description, 1500) : existing.description,
    imageUrl,
    gallery: gallery.length > 0 ? gallery : [imageUrl],
    approvals: documentsVerified ? approvals : [],
    documentsVerified,
    paymentOptions: paymentOptions.length > 0 ? paymentOptions : existing.paymentOptions,
    featured: typeof body.featured === 'boolean' ? body.featured : existing.featured,
    availability:
      body.availability === 'Limited Inventory' ||
      body.availability === 'Upcoming' ||
      body.availability === 'Available'
        ? body.availability
        : existing.availability,
  };

  db.properties[idx] = updated;
  writeDatabase(db);
  res.json({ ok: true, property: updated });
});

app.delete('/api/admin/properties/:id', requireAdmin, (req, res) => {
  const db = readDatabase();
  const next = db.properties.filter((p) => p.id !== req.params.id);
  if (next.length === db.properties.length) {
    res.status(404).json({ error: 'Property not found.' });
    return;
  }
  db.properties = next;
  writeDatabase(db);
  res.json({ ok: true });
});

// Admin Locations CRUD
app.post('/api/admin/locations', requireAdmin, (req, res) => {
  const body = req.body ?? {};
  const name = cleanString(body.name, 90);
  const region = cleanString(body.region, 90);
  const highlight = cleanString(body.highlight, 300);
  const lat = Number(body.lat);
  const lng = Number(body.lng);

  if (!name) {
    res.status(400).json({ error: 'Location name is required.' });
    return;
  }
  const slug = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
  const id = slug ? `${slug}-${crypto.randomBytes(2).toString('hex')}` : `loc-${crypto.randomBytes(3).toString('hex')}`;

  const item: LocationItem = {
    id,
    name,
    region: region || 'India',
    highlight: highlight || 'Emerging real estate corridor curated by Door Bell.',
    lat: Number.isFinite(lat) && Math.abs(lat) <= 90 ? lat : 28.5355,
    lng: Number.isFinite(lng) && Math.abs(lng) <= 180 ? lng : 77.391,
    active: body.active !== false,
  };

  const db = readDatabase();
  db.locations.push(item);
  writeDatabase(db);
  res.status(201).json({ ok: true, location: item });
});

app.delete('/api/admin/locations/:id', requireAdmin, (req, res) => {
  const db = readDatabase();
  const next = db.locations.filter((l) => l.id !== req.params.id);
  if (next.length === db.locations.length) {
    res.status(404).json({ error: 'Location not found.' });
    return;
  }
  db.locations = next;
  writeDatabase(db);
  res.json({ ok: true });
});

// Admin Category Pricing & Booking Plans update
app.put('/api/admin/category-plans', requireAdmin, (req, res) => {
  const plans = req.body?.plans;
  if (!Array.isArray(plans)) {
    res.status(400).json({ error: 'Invalid plans payload.' });
    return;
  }
  const db = readDatabase();
  const updated = db.categoryPlans.map((existing) => {
    const incoming = plans.find((p: { id?: string }) => p && p.id === existing.id);
    if (!incoming) return existing;
    const imgUrl = cleanString(incoming.imageUrl, 400);
    return {
      ...existing,
      startingPriceLabel: cleanString(incoming.startingPriceLabel, 60) || existing.startingPriceLabel,
      minBookingPercent:
        incoming.minBookingPercent !== undefined
          ? Math.min(100, Math.max(0, Number(incoming.minBookingPercent) || 0))
          : existing.minBookingPercent,
      sizeNote: cleanString(incoming.sizeNote, 100) || existing.sizeNote,
      description: cleanString(incoming.description, 400) || existing.description,
      imageUrl: imgUrl && isValidImageUrl(imgUrl) ? imgUrl : existing.imageUrl,
    };
  });
  db.categoryPlans = updated;
  writeDatabase(db);
  res.json({ ok: true, categoryPlans: updated });
});

// Admin Enquiries management & CSV export
app.put('/api/admin/enquiries/:id', requireAdmin, (req, res) => {
  const db = readDatabase();
  const idx = db.enquiries.findIndex((e) => e.id === req.params.id);
  if (idx === -1) {
    res.status(404).json({ error: 'Enquiry not found.' });
    return;
  }
  const status = cleanString(req.body?.status, 40) as EnquiryStatus;
  if (status && ENQUIRY_STATUSES.includes(status)) {
    db.enquiries[idx].status = status;
  }
  if (req.body?.adminNotes !== undefined) {
    db.enquiries[idx].adminNotes = cleanString(req.body.adminNotes, 1000);
  }
  writeDatabase(db);
  res.json({ ok: true, enquiry: db.enquiries[idx] });
});

app.delete('/api/admin/enquiries/:id', requireAdmin, (req, res) => {
  const db = readDatabase();
  db.enquiries = db.enquiries.filter((e) => e.id !== req.params.id);
  writeDatabase(db);
  res.json({ ok: true });
});

app.get('/api/admin/enquiries/export.csv', requireAdmin, (_req, res) => {
  const db = readDatabase();
  const headers = [
    'Ref ID',
    'Date',
    'Full Name',
    'Mobile',
    'WhatsApp',
    'Email',
    'Location',
    'Property Type',
    'Plot Size',
    'Budget',
    'Approval Preference',
    'Payment Preference',
    'Site Visit',
    'Status',
    'Message',
    'Admin Notes',
  ];
  const rows = db.enquiries.map((e) =>
    [
      e.id,
      e.createdAt,
      e.fullName,
      e.mobile,
      e.whatsapp,
      e.email,
      e.location,
      e.propertyType,
      e.plotSize,
      e.budget,
      e.approvalPreferences.join(' | '),
      e.paymentPreference,
      e.siteVisit,
      e.status,
      e.message,
      e.adminNotes,
    ]
      .map(csvEscape)
      .join(',')
  );
  const csv = '\uFEFF' + [headers.map(csvEscape).join(','), ...rows].join('\r\n');
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="door-bell-enquiries.csv"');
  res.send(csv);
});

// Admin Payment verification & protected receipt preview
app.put('/api/admin/payments/:id', requireAdmin, (req, res) => {
  const db = readDatabase();
  const idx = db.payments.findIndex((p) => p.id === req.params.id);
  if (idx === -1) {
    res.status(404).json({ error: 'Payment record not found.' });
    return;
  }
  const status = req.body?.verificationStatus;
  if (status === 'Pending Verification' || status === 'Verified by Admin' || status === 'Rejected') {
    db.payments[idx].verificationStatus = status;
  }
  if (req.body?.adminRemarks !== undefined) {
    db.payments[idx].adminRemarks = cleanString(req.body.adminRemarks, 600);
  }
  writeDatabase(db);
  const { receiptFileName: _rf, receiptMime: _rm, ...safe } = db.payments[idx];
  res.json({ ok: true, payment: safe });
});

app.get('/api/admin/payments/:id/receipt', requireAdmin, (req, res) => {
  const db = readDatabase();
  const payment = db.payments.find((p) => p.id === req.params.id);
  if (!payment || !payment.receiptFileName) {
    res.status(404).json({ error: 'No receipt uploaded for this payment reference.' });
    return;
  }
  const safePath = resolveSafeChildPath(RECEIPTS_DIR, payment.receiptFileName);
  if (!safePath || !fs.existsSync(safePath)) {
    res.status(404).json({ error: 'Receipt file not found.' });
    return;
  }
  res.setHeader('Content-Type', payment.receiptMime || 'image/jpeg');
  res.setHeader('Cache-Control', 'no-store');
  res.sendFile(safePath);
});

// Admin Settings update
app.put('/api/admin/settings', requireAdmin, (req, res) => {
  const db = readDatabase();
  const body = req.body ?? {};
  const yt = cleanString(body.youtubeMusicUrl, 300);
  const gbp = cleanString(body.googleBusinessProfileUrl, 300);
  if (!isSafeHttpUrl(yt) || !isSafeHttpUrl(gbp)) {
    res.status(400).json({ error: 'External URLs must start with http:// or https://.' });
    return;
  }
  const ga = cleanString(body.gaMeasurementId, 40);
  if (ga && !/^G-[A-Z0-9]{4,20}$/.test(ga)) {
    res.status(400).json({ error: 'Google Analytics ID should match format G-XXXXXXXXXX.' });
    return;
  }

  db.settings = {
    brandName: cleanString(body.brandName, 50) || db.settings.brandName,
    tagline: cleanString(body.tagline, 120) || db.settings.tagline,
    primaryPhone: cleanPhone(body.primaryPhone) || db.settings.primaryPhone,
    secondaryPhone: cleanPhone(body.secondaryPhone) || db.settings.secondaryPhone,
    primaryWhatsApp: cleanPhone(body.primaryWhatsApp).replace(/\D/g, '') || db.settings.primaryWhatsApp,
    secondaryWhatsApp: cleanPhone(body.secondaryWhatsApp).replace(/\D/g, '') || db.settings.secondaryWhatsApp,
    email: isValidEmail(cleanString(body.email, 120)) ? cleanString(body.email, 120) || db.settings.email : db.settings.email,
    address: cleanString(body.address, 200) || db.settings.address,
    upiId: cleanString(body.upiId, 100) || db.settings.upiId,
    upiPayeeName: cleanString(body.upiPayeeName, 80) || db.settings.upiPayeeName,
    youtubeMusicUrl: yt || db.settings.youtubeMusicUrl,
    googleBusinessProfileUrl: gbp,
    gaMeasurementId: ga,
    heroHeading: cleanString(body.heroHeading, 140) || db.settings.heroHeading,
    heroSubheading: cleanString(body.heroSubheading, 320) || db.settings.heroSubheading,
  };
  writeDatabase(db);
  res.json({ ok: true, settings: db.settings });
});

// Admin Backup download (never exports password hash/salt)
app.get('/api/admin/backup.json', requireAdmin, (_req, res) => {
  const db = readDatabase();
  const safeExport = {
    exportedAt: new Date().toISOString(),
    brand: db.settings.brandName,
    locations: db.locations,
    properties: db.properties,
    categoryPlans: db.categoryPlans,
    settings: db.settings,
    enquiries: db.enquiries,
    payments: db.payments.map(({ receiptFileName: _rf, receiptMime: _rm, ...rest }) => rest),
  };
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="door-bell-backup.json"');
  res.send(JSON.stringify(safeExport, null, 2));
});

// Unknown API routes return clean JSON 404
app.all('/api/*', (_req, res) => {
  res.status(404).json({ error: 'API endpoint not found.' });
});

async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';
  const http = await import('http');
  const httpServer = http.createServer(app);

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const hmrEnabled =
      process.env.DISABLE_HMR !== 'true' &&
      !process.env.K_SERVICE &&
      !process.env.APP_URL;
    if (!hmrEnabled) {
      // Vite 8 injects /@vite/client and unconditionally opens a WebSocket to port 24678
      // in middlewareMode even when hmr: false and ws: false. Serve a WebSocket-free
      // client shim with full style-injection and HMR-context exports.
      app.get('/@vite/client', (_req, res) => {
        res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
        res.setHeader('Cache-Control', 'no-store');
        res.send(`const sheetsMap = new Map();
const linkSheetsMap = new Map();
let cspNonce;
if (typeof document !== 'undefined') {
  cspNonce = document.querySelector('meta[property=csp-nonce]')?.content;
  document.querySelectorAll('style[data-vite-dev-id]').forEach((el) => {
    sheetsMap.set(el.getAttribute('data-vite-dev-id'), el);
  });
  document.querySelectorAll('link[rel="stylesheet"][data-vite-dev-id]').forEach((el) => {
    linkSheetsMap.set(el.getAttribute('data-vite-dev-id'), el);
  });
}
let lastInsertedStyle;
function updateStyle(id, content) {
  if (typeof document === 'undefined' || linkSheetsMap.has(id)) return;
  let style = sheetsMap.get(id);
  if (!style) {
    style = document.createElement('style');
    style.setAttribute('type', 'text/css');
    style.setAttribute('data-vite-dev-id', id);
    style.textContent = content;
    if (cspNonce) style.setAttribute('nonce', cspNonce);
    if (!lastInsertedStyle) {
      document.head.appendChild(style);
      setTimeout(() => { lastInsertedStyle = undefined; }, 0);
    } else {
      lastInsertedStyle.insertAdjacentElement('afterend', style);
    }
    lastInsertedStyle = style;
  } else if (style.textContent !== content) {
    style.textContent = content;
  }
  sheetsMap.set(id, style);
}
function removeStyle(id) {
  if (typeof document === 'undefined') return;
  if (linkSheetsMap.has(id)) {
    document.querySelectorAll(\`link[rel="stylesheet"][data-vite-dev-id="\${CSS.escape(id)}"]\`).forEach((el) => el.remove());
    linkSheetsMap.delete(id);
  }
  const style = sheetsMap.get(id);
  if (style) {
    document.head.removeChild(style);
    sheetsMap.delete(id);
  }
}
function createHotContext() {
  return {
    data: {},
    accept() {},
    acceptExports() {},
    dispose() {},
    prune() {},
    decline() {},
    invalidate() {},
    on() {},
    off() {},
    send() {},
  };
}
function injectQuery(url, queryToInject) {
  if (url[0] !== '.' && url[0] !== '/') return url;
  const pathname = url.replace(/[?#].*$/, '');
  const { search, hash } = new URL(url, 'http://vite.dev');
  return \`\${pathname}?\${queryToInject}\${search ? '&' + search.slice(1) : ''}\${hash || ''}\`;
}
class ErrorOverlay extends (typeof HTMLElement !== 'undefined' ? HTMLElement : class {}) {
  constructor() { super(); }
}
export { ErrorOverlay, createHotContext, injectQuery, removeStyle, updateStyle };
`);
      });
    }
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: hmrEnabled ? { server: httpServer } : false,
        ws: hmrEnabled ? undefined : false,
        watch: hmrEnabled ? {} : null,
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir, { maxAge: '1d' }));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(distDir, 'index.html'));
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`DOOR BELL server listening on http://localhost:${PORT}`);
  });
}

startServer();
