export const INLINE_FILE_LIMIT_BYTES = 700 * 1024;
export const INLINE_DATAURL_MAX_CHARS = 980000;
export const MAX_ATTACHMENT_METADATA_BYTES = 2147483648;

const BLOCKED_INLINE_MIMES = new Set([
  'text/html',
  'application/xhtml+xml',
  'image/svg+xml',
  'text/javascript',
  'application/javascript',
]);

const SAFE_IMAGE_MIMES = new Set(['image/png', 'image/jpeg', 'image/webp']);

export function isSafePreviewImage(mimeType: string, inlineData: string): boolean {
  return Boolean(
    inlineData &&
      SAFE_IMAGE_MIMES.has(mimeType.toLowerCase()) &&
      inlineData.startsWith('data:image/')
  );
}

export function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes < 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(kb >= 100 ? 0 : 1)} KB`;
  const mb = kb / 1024;
  if (mb < 1024) return `${mb.toFixed(mb >= 100 ? 0 : 1)} MB`;
  const gb = mb / 1024;
  if (gb < 1024) return `${gb.toFixed(gb >= 100 ? 0 : 1)} GB`;
  const tb = gb / 1024;
  return `${tb.toFixed(2)} TB`;
}

export function inferFormatFromFile(file: File): string {
  const ext = file.name.split('.').pop()?.trim().toUpperCase();
  if (ext && ext.length <= 8) return ext;
  if (file.type.includes('pdf')) return 'PDF';
  if (file.type.startsWith('image/')) return 'IMG';
  return 'FILE';
}

export function isValidHttpsUrl(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length < 10 || trimmed.length > 1000) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' && Boolean(parsed.hostname);
  } catch {
    return false;
  }
}

export function deriveFileNameFromUrl(raw: string, fallback = 'Attached File'): string {
  try {
    const parsed = new URL(raw.trim());
    const fileParam = parsed.searchParams.get('file') || parsed.searchParams.get('id') || '';
    if (fileParam) {
      const paramSeg = decodeURIComponent(fileParam.split('/').filter(Boolean).pop() || '').trim();
      if (paramSeg && paramSeg.length >= 2 && paramSeg.length <= 160 && !paramSeg.startsWith(':')) {
        return paramSeg;
      }
    }
    const lastSeg = decodeURIComponent(
      parsed.pathname.split('/').filter(Boolean).pop() || ''
    ).trim();
    if (
      lastSeg &&
      lastSeg.length >= 2 &&
      lastSeg.length <= 160 &&
      !lastSeg.startsWith(':') &&
      lastSeg.toLowerCase() !== 'download.aspx' &&
      lastSeg.toLowerCase() !== 'view'
    ) {
      return lastSeg;
    }
    return `${parsed.hostname} File`;
  } catch {
    return fallback;
  }
}

export function inferFormatFromUrlOrFile(file: File | null, externalUrl?: string): string {
  if (file) return inferFormatFromFile(file);
  if (externalUrl && isValidHttpsUrl(externalUrl)) return 'LINK';
  return 'PDF';
}

export async function downloadAttachmentFile(input: {
  fileName: string;
  mimeType?: string;
  inlineData?: string;
  externalUrl?: string;
}): Promise<boolean> {
  if (typeof document === 'undefined') return false;
  const safeName = (input.fileName || 'attachment').replace(/[\r\n/\\:*?"<>|]+/g, '_').trim() || 'attachment';

  if (input.inlineData && input.inlineData.startsWith('data:')) {
    try {
      let blob: Blob;
      const commaIdx = input.inlineData.indexOf(',');
      const header = commaIdx >= 0 ? input.inlineData.slice(0, commaIdx) : '';
      const payload = commaIdx >= 0 ? input.inlineData.slice(commaIdx + 1) : '';
      if (commaIdx >= 0 && header.includes(';base64')) {
        const mimeMatch = /^data:([^;,]+)/i.exec(header);
        const resolvedMime = input.mimeType || mimeMatch?.[1] || 'application/octet-stream';
        const binary = atob(payload);
        const bytes = new Uint8Array(binary.length);
        for (let i = 0; i < binary.length; i += 1) {
          bytes[i] = binary.charCodeAt(i);
        }
        blob = new Blob([bytes], { type: resolvedMime });
      } else {
        const resp = await fetch(input.inlineData);
        blob = await resp.blob();
      }
      const objectUrl = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = objectUrl;
      link.download = safeName;
      link.rel = 'noopener noreferrer';
      link.style.display = 'none';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.setTimeout(() => URL.revokeObjectURL(objectUrl), 2500);
      return true;
    } catch {
      return false;
    }
  }

  if (input.externalUrl && isValidHttpsUrl(input.externalUrl)) {
    const link = document.createElement('a');
    link.href = input.externalUrl;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.download = safeName;
    link.style.display = 'none';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    return true;
  }

  return false;
}

async function compressImageToInlineDataUrl(
  file: File
): Promise<{ inlineData: string; mimeType: string }> {
  if (typeof document === 'undefined' || !SAFE_IMAGE_MIMES.has(file.type.toLowerCase())) {
    return { inlineData: '', mimeType: file.type.toLowerCase() };
  }
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Image load failed'));
      el.src = objectUrl;
    });
    const maxEdge = 1600;
    const scale = Math.min(1, maxEdge / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
    const width = Math.max(1, Math.round((img.naturalWidth || 1) * scale));
    const height = Math.max(1, Math.round((img.naturalHeight || 1) * scale));
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return { inlineData: '', mimeType: file.type.toLowerCase() };
    ctx.drawImage(img, 0, 0, width, height);

    for (const quality of [0.82, 0.68, 0.54, 0.4]) {
      const candidate = canvas.toDataURL('image/jpeg', quality);
      if (candidate.startsWith('data:image/') && candidate.length <= INLINE_DATAURL_MAX_CHARS) {
        return { inlineData: candidate, mimeType: 'image/jpeg' };
      }
    }
    return { inlineData: '', mimeType: file.type.toLowerCase() };
  } catch {
    return { inlineData: '', mimeType: file.type.toLowerCase() };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export async function readFileForFirestore(file: File): Promise<{
  fileName: string;
  mimeType: string;
  fileSizeBytes: number;
  inlineData: string;
}> {
  let mimeType = (file.type || 'application/octet-stream').toLowerCase();
  const isBlockedMime = BLOCKED_INLINE_MIMES.has(mimeType);

  let inlineData = '';
  if (!isBlockedMime && file.size <= INLINE_FILE_LIMIT_BYTES) {
    inlineData = await new Promise<string>((resolve) => {
      const reader = new FileReader();
      reader.onload = () => {
        const result = typeof reader.result === 'string' ? reader.result : '';
        resolve(result.length <= INLINE_DATAURL_MAX_CHARS ? result : '');
      };
      reader.onerror = () => resolve('');
      reader.readAsDataURL(file);
    });
  } else if (!isBlockedMime && SAFE_IMAGE_MIMES.has(mimeType)) {
    const compressed = await compressImageToInlineDataUrl(file);
    if (compressed.inlineData) {
      inlineData = compressed.inlineData;
      mimeType = compressed.mimeType;
    }
  }

  return {
    fileName: file.name.slice(0, 200),
    mimeType: mimeType.slice(0, 120),
    fileSizeBytes: Math.min(MAX_ATTACHMENT_METADATA_BYTES, Math.max(0, file.size)),
    inlineData,
  };
}
