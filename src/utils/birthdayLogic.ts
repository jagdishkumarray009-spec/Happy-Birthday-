export const BIRTHDAY_PASSWORD = 'Archana';

export const GATE_HEADING = 'A Special Surprise Is Waiting For You! 🎁';
export const GATE_BUTTON = 'Unlock My Surprise 🔐';
export const GATE_ERROR = 'Oops! Wrong Password, Try Again 💗';

export const HERO_HEADING = 'HAPPY BIRTHDAY ARCHNA 🥳🎂';
export const HERO_DATE = '27 December 2026';

export const HEARTFELT_WISH_PARAGRAPHS: readonly string[] = [
  'Happy Birthday Archna! 🥳💗',
  'May your special day be filled with happiness, laughter and beautiful memories.',
  'May all your dreams come true, and may every new day bring new reasons to smile.',
  'Keep Smiling, Keep Shining and Enjoy Your Special Day! ✨🎂',
];

export const HEARTFELT_WISH_FULL_TEXT = HEARTFELT_WISH_PARAGRAPHS.join('\n\n');

export const GIFT_BUTTON_LABEL = 'Open Your Gift 🎁';
export const GIFT_REVEAL_MESSAGE = 'YOU ARE SPECIAL! 💖';

export const FINAL_HEADING = 'Once Again, Happy Birthday Archna! 🥳🎂💖';

export interface PasswordValidationResult {
  valid: boolean;
  error: string | null;
}

/**
 * Case-sensitive password verification.
 * Exact match against "Archana" without lowercasing or trimming inner chars.
 */
export function validatePassword(input: string): PasswordValidationResult {
  if (input === BIRTHDAY_PASSWORD) {
    return { valid: true, error: null };
  }
  return { valid: false, error: GATE_ERROR };
}

export interface CakeState {
  candlesLit: boolean;
  isCut: boolean;
  wishShown: boolean;
}

export const INITIAL_CAKE_STATE: CakeState = {
  candlesLit: true,
  isCut: false,
  wishShown: false,
};

export function blowCandles(state: CakeState): CakeState {
  if (!state.candlesLit) return state;
  return {
    ...state,
    candlesLit: false,
    wishShown: true,
  };
}

export function cutCake(state: CakeState): CakeState {
  if (state.isCut) return state;
  return {
    ...state,
    isCut: true,
  };
}

export function relightAndResetCake(): CakeState {
  return { ...INITIAL_CAKE_STATE };
}

export interface GiftState {
  isOpen: boolean;
  hasOpenedOnce: boolean;
}

export const INITIAL_GIFT_STATE: GiftState = {
  isOpen: false,
  hasOpenedOnce: false,
};

export function toggleGiftOpen(state: GiftState): GiftState {
  const nextOpen = !state.isOpen;
  return {
    isOpen: nextOpen,
    hasOpenedOnce: state.hasOpenedOnce || nextOpen,
  };
}

export function openGiftBox(state: GiftState): GiftState {
  return {
    isOpen: true,
    hasOpenedOnce: true || state.hasOpenedOnce,
  };
}

export interface BirthdayPhoto {
  id: string;
  title: string;
  caption: string;
  dataUrl: string;
  addedAt: number;
}

export function createPhotoRecord(
  id: string,
  fileName: string,
  dataUrl: string,
  addedAt: number = Date.now(),
): BirthdayPhoto {
  const cleanName = fileName
    .replace(/\.[^/.]+$/, '')
    .replace(/[-_]+/g, ' ')
    .trim();
  const title = cleanName.length > 0 ? cleanName.slice(0, 42) : 'Cherished Memory';
  return {
    id,
    title,
    caption: 'Happy Birthday Archna · 27 Dec 2026',
    dataUrl,
    addedAt,
  };
}

export function computeTypedSlice(fullText: string, charCount: number): string {
  const clamped = Math.max(0, Math.min(fullText.length, Math.floor(charCount)));
  return fullText.slice(0, clamped);
}

export function nextCarouselIndex(current: number, total: number, delta: number): number {
  if (total <= 0) return 0;
  return ((current + delta) % total + total) % total;
}

export const FEATURED_BIRTHDAY_PHOTOS: readonly BirthdayPhoto[] = [
  {
    id: 'featured-archna-color',
    title: 'Birthday Girl Archna',
    caption: 'Radiant Smile · 27 Dec 2026',
    dataUrl: '/assets/aistudio/IMG_20261227_003523_365_e30f166a.jpg',
    addedAt: 1766793600000,
  },
  {
    id: 'featured-archna-hearts',
    title: 'Sweetest Smile',
    caption: 'Happy Birthday Archna · 27 Dec 2026',
    dataUrl: '/assets/aistudio/IMG_20261227_003546_392_760e93c0.jpg',
    addedAt: 1766793601000,
  },
];

export interface TimelineRange {
  startTime: number;
  endTime: number;
}

/**
 * Formats seconds as M:SS with non-negative safe clamping.
 */
export function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
  const total = Math.floor(seconds);
  const mins = Math.floor(total / 60);
  const secs = total % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

/**
 * Safely clamps trim start and end seconds within [0, duration], ensuring endTime >= startTime + minGap (when duration allows).
 */
export function clampTimelineRange(
  startTime: number,
  endTime: number,
  duration: number,
  minGap = 1,
): TimelineRange {
  if (!Number.isFinite(duration) || duration <= 0) {
    return { startTime: 0, endTime: 0 };
  }
  const safeGap = Math.min(minGap, duration);
  const rawStart = Number.isFinite(startTime) ? startTime : 0;
  const rawEnd = Number.isFinite(endTime) && endTime > 0 ? endTime : duration;

  const clampedStart = Math.max(0, Math.min(duration - safeGap, rawStart));
  const clampedEnd = Math.max(clampedStart + safeGap, Math.min(duration, rawEnd));

  return {
    startTime: Number(clampedStart.toFixed(1)),
    endTime: Number(clampedEnd.toFixed(1)),
  };
}

export interface MelodyNote {
  freq: number;
  beats: number;
}

// Traditional "Happy Birthday" melody in F major (Hz, relative beats)
export const HAPPY_BIRTHDAY_MELODY: readonly MelodyNote[] = [
  // Happy birthday to you
  { freq: 261.63, beats: 0.75 },
  { freq: 261.63, beats: 0.25 },
  { freq: 293.66, beats: 1 },
  { freq: 261.63, beats: 1 },
  { freq: 349.23, beats: 1 },
  { freq: 329.63, beats: 2 },
  // Happy birthday to you
  { freq: 261.63, beats: 0.75 },
  { freq: 261.63, beats: 0.25 },
  { freq: 293.66, beats: 1 },
  { freq: 261.63, beats: 1 },
  { freq: 392.0, beats: 1 },
  { freq: 349.23, beats: 2 },
  // Happy birthday dear Archna
  { freq: 261.63, beats: 0.75 },
  { freq: 261.63, beats: 0.25 },
  { freq: 523.25, beats: 1 },
  { freq: 440.0, beats: 1 },
  { freq: 349.23, beats: 1 },
  { freq: 329.63, beats: 1 },
  { freq: 293.66, beats: 1.75 },
  // Happy birthday to you
  { freq: 466.16, beats: 0.75 },
  { freq: 466.16, beats: 0.25 },
  { freq: 440.0, beats: 1 },
  { freq: 349.23, beats: 1 },
  { freq: 392.0, beats: 1 },
  { freq: 349.23, beats: 2.5 },
];
