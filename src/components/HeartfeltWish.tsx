import { useEffect, useRef, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import {
  HEARTFELT_WISH_FULL_TEXT,
  computeTypedSlice,
} from '../utils/birthdayLogic';

export function HeartfeltWish() {
  const sectionRef = useRef<HTMLElement | null>(null);
  const [hasStarted, setHasStarted] = useState(false);
  const [charCount, setCharCount] = useState(0);
  const [runId, setRunId] = useState(0);

  const isComplete = charCount >= HEARTFELT_WISH_FULL_TEXT.length;

  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;
    if (hasStarted) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setHasStarted(true);
          observer.disconnect();
        }
      },
      { threshold: 0.25 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [hasStarted]);

  useEffect(() => {
    if (!hasStarted) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReducedMotion) {
      setCharCount(HEARTFELT_WISH_FULL_TEXT.length);
      return;
    }

    setCharCount(0);
    const total = HEARTFELT_WISH_FULL_TEXT.length;
    const timer = window.setInterval(() => {
      setCharCount((prev) => {
        if (prev >= total) {
          window.clearInterval(timer);
          return total;
        }
        return prev + 2;
      });
    }, 34);

    return () => window.clearInterval(timer);
  }, [hasStarted, runId]);

  const handleReplay = () => {
    setHasStarted(true);
    setRunId((id) => id + 1);
  };

  const typed = computeTypedSlice(HEARTFELT_WISH_FULL_TEXT, charCount);
  const paragraphs = typed.split('\n\n');

  return (
    <section
      ref={sectionRef}
      id="wish"
      className="relative z-10 w-full max-w-4xl mx-auto px-4 sm:px-6 py-20 sm:py-28"
      data-testid="heartfelt-wish-section"
    >
      <div className="text-center mb-10">
        <p className="text-xs sm:text-sm font-medium tracking-[0.18em] text-[#f6d58e] mb-3">
          From The Heart
        </p>
        <h2 className="font-display text-3xl sm:text-5xl font-semibold luxury-gradient-text leading-tight">
          A Birthday Wish For You
        </h2>
      </div>

      <div className="relative rounded-3xl surface-panel px-7 py-10 sm:px-14 sm:py-14 text-center">
        {/* Delicate rose-gold corner flourishes */}
        <span className="sr-only">Heartfelt birthday message</span>
        <div
          className="min-h-[260px] sm:min-h-[240px] flex flex-col justify-center space-y-6"
          aria-live="polite"
        >
          {paragraphs.map((para, idx) => (
            <p
              key={idx}
              className={
                idx === 0
                  ? 'font-display text-2xl sm:text-4xl font-semibold text-[#ffe8b5] gold-glow-text leading-snug'
                  : idx === paragraphs.length - 1 && isComplete
                    ? 'font-display italic text-xl sm:text-2xl text-[#fbcfe8] pink-glow-text leading-relaxed'
                    : 'text-base sm:text-xl text-[#f7eaf6] leading-relaxed font-normal max-w-2xl mx-auto'
              }
            >
              {para}
              {!isComplete && idx === paragraphs.length - 1 && (
                <span
                  aria-hidden="true"
                  className="inline-block w-[2px] h-[1.05em] bg-[#f6d58e] align-middle ml-1 animate-wish-caret"
                />
              )}
            </p>
          ))}
        </div>

        {/* Accessible complete fallback text visually hidden while typing */}
        {!isComplete && (
          <span className="sr-only">{HEARTFELT_WISH_FULL_TEXT}</span>
        )}

        <div className="mt-10 flex items-center justify-center gap-4">
          {!isComplete ? (
            <button
              type="button"
              onClick={() => setCharCount(HEARTFELT_WISH_FULL_TEXT.length)}
              className="h-10 px-5 rounded-xl text-xs sm:text-sm font-medium btn-ghost-luxury cursor-pointer whitespace-nowrap"
            >
              Show Full Message
            </button>
          ) : (
            <button
              type="button"
              onClick={handleReplay}
              className="h-10 px-5 rounded-xl text-xs sm:text-sm font-medium btn-ghost-luxury flex items-center gap-2 cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5 text-[#f6d58e]" aria-hidden="true" />
              <span>Replay Wish</span>
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
