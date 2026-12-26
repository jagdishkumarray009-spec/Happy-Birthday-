import { useState } from 'react';
import confetti from 'canvas-confetti';
import { ArrowUp, Sparkles } from 'lucide-react';
import { HERO_DATE } from '../utils/birthdayLogic';
import { audioEngine } from '../utils/audioEngine';
import { AmbientBackdrop } from './AmbientBackdrop';

export function FinalCelebration() {
  const [burstCount, setBurstCount] = useState(0);

  const handleGrandFinale = () => {
    setBurstCount((c) => c + 1);
    audioEngine.playFireworkPop();
    window.setTimeout(() => audioEngine.playUnlockChime(), 160);

    const end = Date.now() + 1800;
    const colors = ['#f9d690', '#f472b6', '#c084fc', '#fff5e4', '#fb7185'];

    const frame = () => {
      confetti({
        particleCount: 7,
        angle: 60,
        spread: 62,
        origin: { x: 0, y: 0.65 },
        colors,
      });
      confetti({
        particleCount: 7,
        angle: 120,
        spread: 62,
        origin: { x: 1, y: 0.65 },
        colors,
      });
      if (Date.now() < end) {
        window.requestAnimationFrame(frame);
      }
    };
    frame();
  };

  return (
    <section
      id="finale"
      className="relative z-10 min-h-[82vh] w-full flex flex-col items-center justify-center overflow-hidden px-4 sm:px-6 py-24 text-center"
      data-testid="final-celebration-section"
      style={{
        background:
          'radial-gradient(circle at 50% 45%, rgba(236, 72, 153, 0.24), transparent 55%), radial-gradient(circle at 30% 70%, rgba(246, 213, 142, 0.16), transparent 50%), linear-gradient(180deg, rgba(18, 6, 31, 0) 0%, rgba(28, 8, 44, 0.9) 35%, #12051d 100%)',
      }}
    >
      <AmbientBackdrop
        mode="finale"
        fireworkTrigger={burstCount}
        className="absolute inset-0 pointer-events-none z-0"
      />

      <div className="relative z-10 max-w-4xl mx-auto">
        <p className="text-xs sm:text-sm font-medium tracking-[0.22em] text-[#f6d58e] mb-5">
          {HERO_DATE}
        </p>

        <h2 className="font-display text-[clamp(2.1rem,5.4vw,4.4rem)] font-bold leading-tight [text-wrap:balance] mb-6">
          <span className="luxury-gradient-text title-3d">Once Again, Happy Birthday Archna!</span>{' '}
          <span className="emoji-reset text-[0.78em] align-middle" aria-hidden="true">🥳🎂💖</span>
        </h2>

        <p className="text-base sm:text-lg text-[#eddbf0] max-w-xl mx-auto leading-relaxed mb-10">
          Here&apos;s to laughter that never fades, dreams that soar higher every year, and endless golden memories ahead.
        </p>

        <div className="flex flex-wrap items-center justify-center gap-4">
          <button
            type="button"
            onClick={handleGrandFinale}
            className="h-12 px-8 rounded-xl font-semibold text-sm sm:text-base btn-gold flex items-center gap-2 cursor-pointer whitespace-nowrap"
          >
            <Sparkles className="w-4 h-4" aria-hidden="true" />
            <span>Fireworks & Golden Confetti</span>
          </button>

          <a
            href="#top"
            className="h-12 px-6 rounded-xl font-medium text-sm btn-ghost-luxury flex items-center gap-2 whitespace-nowrap"
          >
            <ArrowUp className="w-4 h-4 text-[#f6d58e]" aria-hidden="true" />
            <span>Back to Top</span>
          </a>
        </div>
      </div>

      <footer className="relative z-10 mt-20 pt-6 border-t border-[#f0b7ad]/18 w-full max-w-4xl text-xs text-[#cbb0cf]">
        Made with love for Archna · 27 December 2026
      </footer>
    </section>
  );
}
