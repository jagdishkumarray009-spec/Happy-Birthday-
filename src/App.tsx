import { useEffect, useState } from 'react';
import { audioEngine } from './utils/audioEngine';
import { AmbientBackdrop } from './components/AmbientBackdrop';
import { BirthdayCake3D } from './components/BirthdayCake3D';
import { FinalCelebration } from './components/FinalCelebration';
import { HeartfeltWish } from './components/HeartfeltWish';
import { HeroCelebration } from './components/HeroCelebration';
import { MusicToggle } from './components/MusicToggle';
import { PasswordGate } from './components/PasswordGate';
import { PhotoGallery } from './components/PhotoGallery';
import { SurpriseGiftSection } from './components/SurpriseGiftSection';

export default function App() {
  const [isUnlocked, setIsUnlocked] = useState(false);
  const [fireworkTrigger, setFireworkTrigger] = useState(0);

  // Load any saved custom music from IndexedDB and attempt automatic playback right on website open
  useEffect(() => {
    audioEngine.initFromStorage();

    // If the browser blocked autoplay until the first click/tap, resume immediately on first interaction
    const resumeOnGesture = () => {
      const snap = audioEngine.getSnapshot();
      if (snap.hasCustomTrack && snap.autoPlay && snap.autoplayBlocked) {
        audioEngine.tryAutoStartOnOpen();
      }
      window.removeEventListener('pointerdown', resumeOnGesture);
    };
    window.addEventListener('pointerdown', resumeOnGesture);
    return () => window.removeEventListener('pointerdown', resumeOnGesture);
  }, []);

  const handleUnlock = () => {
    setIsUnlocked(true);
    setFireworkTrigger((n) => n + 1);
  };

  // Strictly prevent rendering any birthday content before the correct password is entered
  if (!isUnlocked) {
    return (
      <div data-app-state="locked">
        <MusicToggle />
        <PasswordGate onUnlock={handleUnlock} />
      </div>
    );
  }

  return (
    <div
      className="relative min-h-screen w-full overflow-x-clip text-[#fdf6fa]"
      data-app-state="unlocked"
    >
      <AmbientBackdrop mode="celebration" fireworkTrigger={fireworkTrigger} />
      <MusicToggle />

      <main className="relative z-10">
        <HeroCelebration onFireworkBurst={() => setFireworkTrigger((n) => n + 1)} />

        <div className="w-full max-w-4xl mx-auto px-6">
          <div className="h-px bg-gradient-to-r from-transparent via-[#f0b7ad]/35 to-transparent" />
        </div>

        <BirthdayCake3D />

        <div className="w-full max-w-4xl mx-auto px-6">
          <div className="h-px bg-gradient-to-r from-transparent via-[#f0b7ad]/35 to-transparent" />
        </div>

        <HeartfeltWish />

        <div className="w-full max-w-4xl mx-auto px-6">
          <div className="h-px bg-gradient-to-r from-transparent via-[#f0b7ad]/35 to-transparent" />
        </div>

        <SurpriseGiftSection />

        <div className="w-full max-w-4xl mx-auto px-6">
          <div className="h-px bg-gradient-to-r from-transparent via-[#f0b7ad]/35 to-transparent" />
        </div>

        <PhotoGallery />

        <FinalCelebration />
      </main>
    </div>
  );
}
