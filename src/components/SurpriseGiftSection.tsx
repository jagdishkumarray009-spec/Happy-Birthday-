import { useState } from 'react';
import confetti from 'canvas-confetti';
import { RotateCcw, Sparkles } from 'lucide-react';
import {
  GIFT_BUTTON_LABEL,
  INITIAL_GIFT_STATE,
  openGiftBox,
  toggleGiftOpen,
  type GiftState,
} from '../utils/birthdayLogic';
import { audioEngine } from '../utils/audioEngine';
import { GiftBox3D } from './GiftBox3D';

export function SurpriseGiftSection() {
  const [giftState, setGiftState] = useState<GiftState>(INITIAL_GIFT_STATE);

  const handleOpenGift = () => {
    const next = giftState.isOpen ? toggleGiftOpen(giftState) : openGiftBox(giftState);
    setGiftState(next);

    if (next.isOpen) {
      audioEngine.playGiftOpen();
      const heartShape =
        typeof confetti.shapeFromText === 'function'
          ? confetti.shapeFromText({ text: '💖', scalar: 2.2 })
          : undefined;

      confetti({
        particleCount: 110,
        spread: 100,
        origin: { y: 0.56 },
        colors: ['#f9d690', '#f472b6', '#c084fc', '#fff5e4', '#fb7185'],
      });

      if (heartShape) {
        window.setTimeout(() => {
          confetti({
            particleCount: 18,
            spread: 85,
            scalar: 2,
            origin: { y: 0.5 },
            shapes: [heartShape],
          });
        }, 180);
      }
    }
  };

  return (
    <section
      id="gift"
      className="relative z-10 w-full max-w-5xl mx-auto px-4 sm:px-6 py-20 sm:py-28 text-center"
      data-testid="surprise-gift-section"
    >
      <div className="max-w-2xl mx-auto mb-6">
        <p className="text-xs sm:text-sm font-medium tracking-[0.18em] text-[#f6d58e] mb-3">
          Wrapped With Love
        </p>
        <h2 className="font-display text-3xl sm:text-5xl font-semibold luxury-gradient-text leading-tight mb-3">
          Your Surprise Gift
        </h2>
        <p className="text-sm sm:text-base text-[#e3cfe5] leading-relaxed">
          Tap the button below to untie the golden bow and reveal what awaits inside.
        </p>
      </div>

      <div className="relative max-w-2xl mx-auto">
        <GiftBox3D isOpen={giftState.isOpen} size="large" testId="surprise-gift-box" />

        {giftState.isOpen && (
          <div
            className="mt-2 mb-6 animate-fade-up"
            data-testid="gift-reveal-message"
          >
            <p className="inline-flex items-center justify-center gap-3 font-display text-3xl sm:text-5xl font-bold tracking-wide">
              <Sparkles className="w-6 h-6 sm:w-8 sm:h-8 text-[#f6d58e]" aria-hidden="true" />
              <span className="luxury-gradient-text gold-glow-text">YOU ARE SPECIAL!</span>
              <span className="emoji-reset text-[0.88em]" aria-hidden="true">💖</span>
              <Sparkles className="w-6 h-6 sm:w-8 sm:h-8 text-[#f6d58e]" aria-hidden="true" />
            </p>
            <p className="mt-3 text-sm sm:text-base text-[#eddbf0] max-w-md mx-auto">
              You light up every room you enter, and today the whole world celebrates you.
            </p>
          </div>
        )}

        <div className="mt-4 flex flex-wrap items-center justify-center gap-3">
          {!giftState.isOpen ? (
            <button
              type="button"
              onClick={handleOpenGift}
              className="h-12 px-8 rounded-xl font-semibold text-sm sm:text-base text-white btn-luxury cursor-pointer whitespace-nowrap"
            >
              {GIFT_BUTTON_LABEL}
            </button>
          ) : (
            <button
              type="button"
              onClick={handleOpenGift}
              className="h-11 px-6 rounded-xl font-medium text-sm btn-ghost-luxury flex items-center gap-2 cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="w-4 h-4 text-[#f6d58e]" aria-hidden="true" />
              <span>Close Gift Box</span>
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
