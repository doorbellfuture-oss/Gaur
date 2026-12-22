export function extractYouTubeVideoId(url: string): string | null {
  const trimmed = (url || '').trim();
  if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) return trimmed;
  try {
    const parsed = new URL(trimmed);
    const host = parsed.hostname.toLowerCase();
    if (host.includes('youtu.be')) {
      const id = parsed.pathname.split('/').filter(Boolean)[0] || '';
      return /^[a-zA-Z0-9_-]{11}$/.test(id) ? id : null;
    }
    if (host.includes('youtube.com')) {
      const v = parsed.searchParams.get('v');
      if (v && /^[a-zA-Z0-9_-]{11}$/.test(v)) return v;
      const parts = parsed.pathname.split('/').filter(Boolean);
      for (const prefix of ['embed', 'shorts', 'live']) {
        const idx = parts.indexOf(prefix);
        if (idx >= 0 && parts[idx + 1] && /^[a-zA-Z0-9_-]{11}$/.test(parts[idx + 1])) {
          return parts[idx + 1];
        }
      }
    }
    return null;
  } catch {
    return null;
  }
}

export function buildWhatsAppUrl(phoneDigits: string, message: string): string {
  const cleaned = phoneDigits.replace(/\D/g, '');
  const full = cleaned.length === 10 ? `91${cleaned}` : cleaned;
  return `https://wa.me/${full}?text=${encodeURIComponent(message)}`;
}

export function buildTelUrl(phoneDigits: string): string {
  const cleaned = phoneDigits.replace(/\D/g, '');
  const full = cleaned.length === 10 ? `+91${cleaned}` : `+${cleaned}`;
  return `tel:${full}`;
}

export function buildUpiUri(upiId: string, payeeName: string, amount?: string, note?: string): string {
  const params = new URLSearchParams();
  params.set('pa', upiId.trim());
  params.set('pn', payeeName.trim() || 'DOOR BELL');
  params.set('cu', 'INR');
  const numericAmount = Number(String(amount || '').replace(/[^\d.]/g, ''));
  if (Number.isFinite(numericAmount) && numericAmount > 0) {
    params.set('am', numericAmount.toFixed(2));
  }
  if (note && note.trim()) {
    params.set('tn', note.trim().slice(0, 60));
  }
  return `upi://pay?${params.toString()}`;
}

export function downloadQrFromContainer(container: HTMLElement | null, filename: string): boolean {
  if (!container) return false;
  const svg = container.querySelector('svg');
  if (!svg) return false;
  const serializer = new XMLSerializer();
  const svgStr = serializer.serializeToString(svg);
  const svgBlob = new Blob([svgStr], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(svgBlob);
  const img = new Image();
  img.onload = () => {
    const size = 640;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, size, size);
      const pad = 48;
      ctx.drawImage(img, pad, pad, size - pad * 2, size - pad * 2);
      const link = document.createElement('a');
      link.download = filename;
      link.href = canvas.toDataURL('image/png');
      link.click();
    }
    URL.revokeObjectURL(url);
  };
  img.onerror = () => URL.revokeObjectURL(url);
  img.src = url;
  return true;
}

export function isValidClientUrl(url: string): boolean {
  if (!url) return false;
  if (url.startsWith('/')) return true;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export const DEFAULT_WHATSAPP_MESSAGE =
  'Hello Door Bell Team, I am interested in your property investment opportunities. Please share available projects, prices and details.';
