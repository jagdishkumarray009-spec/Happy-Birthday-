import { FEATURED_BIRTHDAY_PHOTOS, type BirthdayPhoto } from './birthdayLogic';

const STORAGE_KEY = 'archna_birthday_gallery_v2';
const MAX_DIMENSION = 1280;
const JPEG_QUALITY = 0.82;

export function loadStoredPhotos(): BirthdayPhoto[] {
  if (typeof window === 'undefined') return [...FEATURED_BIRTHDAY_PHOTOS];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [...FEATURED_BIRTHDAY_PHOTOS];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [...FEATURED_BIRTHDAY_PHOTOS];
    return parsed.filter(
      (item): item is BirthdayPhoto =>
        Boolean(item) &&
        typeof item.id === 'string' &&
        typeof item.title === 'string' &&
        typeof item.dataUrl === 'string' &&
        (item.dataUrl.startsWith('data:image/') || item.dataUrl.startsWith('/assets/')),
    );
  } catch {
    return [...FEATURED_BIRTHDAY_PHOTOS];
  }
}

export function saveStoredPhotos(photos: BirthdayPhoto[]): boolean {
  if (typeof window === 'undefined') return false;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(photos));
    return true;
  } catch {
    return false;
  }
}

/**
 * Compresses an uploaded image file client-side to a crisp data URL suitable for local persistence.
 */
export function compressImageFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read selected image.'));
    reader.onload = () => {
      const src = typeof reader.result === 'string' ? reader.result : '';
      const img = new Image();
      img.onerror = () => reject(new Error('Selected file is not a valid image.'));
      img.onload = () => {
        const scale = Math.min(1, MAX_DIMENSION / Math.max(img.width, img.height));
        const targetW = Math.max(1, Math.round(img.width * scale));
        const targetH = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = targetW;
        canvas.height = targetH;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(src);
          return;
        }
        ctx.drawImage(img, 0, 0, targetW, targetH);
        resolve(canvas.toDataURL('image/jpeg', JPEG_QUALITY));
      };
      img.src = src;
    };
    reader.readAsDataURL(file);
  });
}
