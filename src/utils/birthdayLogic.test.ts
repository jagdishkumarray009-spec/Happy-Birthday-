import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BIRTHDAY_PASSWORD,
  FEATURED_BIRTHDAY_PHOTOS,
  GATE_ERROR,
  HAPPY_BIRTHDAY_MELODY,
  HEARTFELT_WISH_FULL_TEXT,
  INITIAL_CAKE_STATE,
  INITIAL_GIFT_STATE,
  blowCandles,
  clampTimelineRange,
  computeTypedSlice,
  createPhotoRecord,
  cutCake,
  formatTime,
  nextCarouselIndex,
  openGiftBox,
  relightAndResetCake,
  toggleGiftOpen,
  validatePassword,
} from './birthdayLogic';

test('validatePassword enforces exact case-sensitive match for Archana', () => {
  assert.deepEqual(validatePassword('Archana'), { valid: true, error: null });
  assert.equal(BIRTHDAY_PASSWORD, 'Archana');

  const wrongCases = ['archana', 'ARCHANA', 'Archna', ' Archana', 'Archana ', '', '1234'];
  for (const candidate of wrongCases) {
    assert.deepEqual(validatePassword(candidate), {
      valid: false,
      error: GATE_ERROR,
    });
  }
});

test('cake state transitions blow candles, cut slice, and reset cleanly', () => {
  assert.deepEqual(INITIAL_CAKE_STATE, {
    candlesLit: true,
    isCut: false,
    wishShown: false,
  });

  const blown = blowCandles(INITIAL_CAKE_STATE);
  assert.equal(blown.candlesLit, false);
  assert.equal(blown.wishShown, true);
  assert.equal(blown.isCut, false);

  const cut = cutCake(blown);
  assert.equal(cut.isCut, true);
  assert.equal(cut.candlesLit, false);
  assert.equal(cut.wishShown, true);

  const reset = relightAndResetCake();
  assert.deepEqual(reset, INITIAL_CAKE_STATE);
});

test('gift box state opens and remembers it was opened', () => {
  const opened = openGiftBox(INITIAL_GIFT_STATE);
  assert.equal(opened.isOpen, true);
  assert.equal(opened.hasOpenedOnce, true);

  const closedAgain = toggleGiftOpen(opened);
  assert.equal(closedAgain.isOpen, false);
  assert.equal(closedAgain.hasOpenedOnce, true);
});

test('createPhotoRecord derives readable title and strips file extension', () => {
  const photo = createPhotoRecord('p1', 'birthday_dinner-2026.jpg', 'data:image/jpeg;base64,abc', 100);
  assert.equal(photo.id, 'p1');
  assert.equal(photo.title, 'birthday dinner 2026');
  assert.equal(photo.addedAt, 100);

  const fallback = createPhotoRecord('p2', '.png', 'data:image/png;base64,xyz', 200);
  assert.equal(fallback.title, 'Cherished Memory');
});

test('computeTypedSlice clamps bounds safely', () => {
  assert.equal(computeTypedSlice(HEARTFELT_WISH_FULL_TEXT, -5), '');
  assert.equal(computeTypedSlice(HEARTFELT_WISH_FULL_TEXT, 5), 'Happy');
  assert.equal(
    computeTypedSlice(HEARTFELT_WISH_FULL_TEXT, HEARTFELT_WISH_FULL_TEXT.length + 50),
    HEARTFELT_WISH_FULL_TEXT,
  );
});

test('nextCarouselIndex wraps both forward and backward safely', () => {
  assert.equal(nextCarouselIndex(0, 3, -1), 2);
  assert.equal(nextCarouselIndex(2, 3, 1), 0);
  assert.equal(nextCarouselIndex(1, 3, 1), 2);
  assert.equal(nextCarouselIndex(0, 0, 1), 0);
});

test('HAPPY_BIRTHDAY_MELODY has all 25 notes with positive frequencies and beats', () => {
  assert.equal(HAPPY_BIRTHDAY_MELODY.length, 25);
  for (const note of HAPPY_BIRTHDAY_MELODY) {
    assert.ok(note.freq > 200 && note.freq < 700);
    assert.ok(note.beats > 0);
  }
});

test('formatTime formats seconds cleanly as M:SS', () => {
  assert.equal(formatTime(0), '0:00');
  assert.equal(formatTime(-12), '0:00');
  assert.equal(formatTime(7), '0:07');
  assert.equal(formatTime(75.8), '1:15');
  assert.equal(formatTime(NaN), '0:00');
});

test('clampTimelineRange keeps start and end within track duration', () => {
  assert.deepEqual(clampTimelineRange(-5, 500, 120), { startTime: 0, endTime: 120 });
  assert.deepEqual(clampTimelineRange(30, 30.2, 120), { startTime: 30, endTime: 31 });
  assert.deepEqual(clampTimelineRange(125, 130, 120), { startTime: 119, endTime: 120 });
  assert.deepEqual(clampTimelineRange(10, 40, 0), { startTime: 0, endTime: 0 });
});

test('FEATURED_BIRTHDAY_PHOTOS includes both attached local photos', () => {
  assert.equal(FEATURED_BIRTHDAY_PHOTOS.length, 2);
  assert.ok(FEATURED_BIRTHDAY_PHOTOS[0].dataUrl.startsWith('/assets/aistudio/'));
  assert.ok(FEATURED_BIRTHDAY_PHOTOS[1].dataUrl.startsWith('/assets/aistudio/'));
});
