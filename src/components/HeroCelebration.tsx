import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import confetti from 'canvas-confetti';
import { ChevronDown, Sparkles } from 'lucide-react';
import { FEATURED_BIRTHDAY_PHOTOS, HERO_DATE } from '../utils/birthdayLogic';
import { audioEngine } from '../utils/audioEngine';

interface HeroCelebrationProps {
  onFireworkBurst: () => void;
}

export function HeroCelebration({ onFireworkBurst }: HeroCelebrationProps) {
  const containerRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) return;

    const ctx = gsap.context(() => {
      gsap.from('.hero-stagger', {
        y: 26,
        opacity: 0,
        duration: 0.65,
        stagger: 0.08,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
      });
    }, el);

    return () => ctx.revert();
  }, []);

  const handleCelebrateClick = () => {
    onFireworkBurst();
    audioEngine.playFireworkPop();
    confetti({
      particleCount: 100,
      spread: 90,
      origin: { y: 0.52 },
      colors: ['#f9d690', '#f472b6', '#c084fc', '#fff5e4', '#fb7185'],
    });
  };

  const primaryPhoto = FEATURED_BIRTHDAY_PHOTOS[0];
  const secondaryPhoto = FEATURED_BIRTHDAY_PHOTOS[1];

  return (
    <section
      ref={containerRef}
      id="top"
      className="relative z-10 min-h-[94vh] w-full flex flex-col items-center justify-center px-4 sm:px-6 pt-24 pb-16 text-center"
      data-testid="hero-celebration"
    >
      <p className="hero-stagger font-sans-body text-xs sm:text-sm font-medium tracking-[0.22em] text-[#f6d58e] mb-4">
        {HERO_DATE}
      </p>

      <h1 className="hero-stagger font-display text-[clamp(2.35rem,6vw,4.95rem)] font-bold leading-[1.08] tracking-tight max-w-5xl [text-wrap:balance] mb-5">
        <span className="luxury-gradient-text title-3d">HAPPY BIRTHDAY ARCHNA</span>{' '}
        <span className="emoji-reset text-[0.78em] align-middle" aria-hidden="true">🥳🎂</span>
      </h1>

      {/* Featured Birthday Girl Portrait Pair */}
      <div
        className="hero-stagger relative flex items-center justify-center gap-4 sm:gap-6 my-5 sm:my-7"
        aria-label="Birthday girl Archna portraits"
      >
        <div
          className="relative w-[132px] h-[176px] sm:w-[172px] sm:h-[228px] rounded-[24px] p-1.5 bg-gradient-to-br from-[#f9dc98] via-[#f472b6] to-[#a855f7] shadow-[0_22px_50px_-14px_rgba(244,114,182,0.5)] transition-transform duration-500 hover:scale-[1.03]"
          style={{ transform: 'rotate(-4deg)' }}
        >
          <div className="w-full h-full rounded-[19px] overflow-hidden bg-[#1a082b]">
            <img
              src={primaryPhoto.dataUrl}
              alt={primaryPhoto.title}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover object-top"
            />
          </div>
        </div>

        <div
          className="relative w-[124px] h-[166px] sm:w-[162px] sm:h-[216px] rounded-[24px] p-1.5 bg-gradient-to-br from-[#e9d5ff] via-[#f9dc98] to-[#f472b6] shadow-[0_22px_50px_-14px_rgba(246,213,142,0.45)] transition-transform duration-500 hover:scale-[1.03]"
          style={{ transform: 'rotate(5deg) translateY(8px)' }}
        >
          <div className="w-full h-full rounded-[19px] overflow-hidden bg-[#1a082b]">
            <img
              src={secondaryPhoto.dataUrl}
              alt={secondaryPhoto.title}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover object-top"
            />
          </div>
        </div>
      </div>

      <p className="hero-stagger text-sm sm:text-base font-medium tracking-[0.14em] text-[#f9d690] mb-3">
        Birthday Girl
      </p>

      <p className="hero-stagger text-base sm:text-lg text-[#eddbf0] max-w-2xl leading-relaxed mb-8">
        A golden evening under the stars crafted just for you — explore your interactive 3D cake, unwrap your surprise gift, and celebrate every radiant moment.
      </p>

      <div className="hero-stagger flex flex-wrap items-center justify-center gap-3 sm:gap-4 mb-10">
        <a
          href="#cake"
          className="h-12 px-7 rounded-xl font-semibold text-sm sm:text-base text-white btn-luxury flex items-center justify-center whitespace-nowrap"
        >
          See Your 3D Cake
        </a>

        <button
          type="button"
          onClick={handleCelebrateClick}
          className="h-12 px-6 rounded-xl font-semibold text-sm sm:text-base btn-gold flex items-center gap-2 whitespace-nowrap cursor-pointer"
        >
          <Sparkles className="w-4 h-4" aria-hidden="true" />
          <span>Launch Fireworks</span>
        </button>
      </div>

      {/* Quiet single-line chapter navigation links */}
      <nav
        aria-label="Birthday sections"
        className="hero-stagger flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs sm:text-sm text-[#e0cae2] mb-10"
      >
        <a href="#cake" className="hover:text-[#f6d58e] transition-colors whitespace-nowrap">
          3D Cake
        </a>
        <span aria-hidden="true" className="text-pink-300/40">·</span>
        <a href="#wish" className="hover:text-[#f6d58e] transition-colors whitespace-nowrap">
          Birthday Wish
        </a>
        <span aria-hidden="true" className="text-pink-300/40">·</span>
        <a href="#gift" className="hover:text-[#f6d58e] transition-colors whitespace-nowrap">
          Surprise Gift
        </a>
        <span aria-hidden="true" className="text-pink-300/40">·</span>
        <a href="#gallery" className="hover:text-[#f6d58e] transition-colors whitespace-nowrap">
          Photo Gallery
        </a>
        <span aria-hidden="true" className="text-pink-300/40">·</span>
        <a href="#finale" className="hover:text-[#f6d58e] transition-colors whitespace-nowrap">
          Finale
        </a>
      </nav>

      <a
        href="#cake"
        aria-label="Scroll down to the 3D birthday cake"
        className="hero-stagger inline-flex flex-col items-center gap-1.5 text-xs text-[#cbb0cf] hover:text-[#f6d58e] transition-colors animate-float-slow"
      >
        <span>Scroll to celebrate</span>
        <ChevronDown className="w-5 h-5" aria-hidden="true" />
      </a>
    </section>
  );
}
