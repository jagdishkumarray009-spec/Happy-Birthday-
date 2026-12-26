import { useState, type FormEvent } from 'react';
import { Eye, EyeOff, Lock, Sparkles } from 'lucide-react';
import confetti from 'canvas-confetti';
import {
  GATE_BUTTON,
  validatePassword,
} from '../utils/birthdayLogic';
import { audioEngine } from '../utils/audioEngine';
import { AmbientBackdrop } from './AmbientBackdrop';
import { GiftBox3D } from './GiftBox3D';

interface PasswordGateProps {
  onUnlock: () => void;
}

export function PasswordGate({ onUnlock }: PasswordGateProps) {
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [shakeKey, setShakeKey] = useState(0);
  const [unlocking, setUnlocking] = useState(false);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (unlocking) return;

    const result = validatePassword(password);
    if (!result.valid) {
      setError(result.error);
      setShakeKey((k) => k + 1);
      audioEngine.playWrongPasswordTone();
      return;
    }

    setError(null);
    setUnlocking(true);
    audioEngine.playUnlockChime();
    audioEngine.startMusic();

    confetti({
      particleCount: 110,
      spread: 85,
      origin: { y: 0.48 },
      colors: ['#f472b6', '#f9d690', '#c084fc', '#fff5e4', '#fb7185'],
    });

    window.setTimeout(() => {
      onUnlock();
    }, 1050);
  };

  return (
    <div
      className={`fixed inset-0 z-50 flex flex-col items-center justify-center overflow-y-auto px-4 py-8 transition-all duration-700 ${
        unlocking ? 'opacity-0 scale-105' : 'opacity-100 scale-100'
      }`}
      style={{
        background:
          'radial-gradient(circle at 22% 18%, rgba(236, 72, 153, 0.34), transparent 44%), radial-gradient(circle at 80% 24%, rgba(168, 85, 247, 0.36), transparent 48%), linear-gradient(155deg, #12061e 0%, #260b3b 48%, #41124a 82%, #190726 100%)',
      }}
      data-testid="password-gate"
    >
      <AmbientBackdrop mode="gate" />

      <main className="relative z-10 w-full max-w-md flex flex-col items-center text-center">
        <div className="w-full max-w-[300px] mb-1">
          <GiftBox3D isOpen={unlocking} size="compact" testId="gate-gift-box" />
        </div>

        <h1 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight leading-tight [text-wrap:balance] mb-3">
          <span className="luxury-gradient-text">A Special Surprise Is Waiting For You!</span>{' '}
          <span className="emoji-reset" role="img" aria-label="gift">🎁</span>
        </h1>

        <p className="text-sm sm:text-base text-[#e6d2e8] mb-6 max-w-sm leading-relaxed">
          Enter the secret password to unwrap your magical birthday celebration.
        </p>

        <form
          onSubmit={handleSubmit}
          className={`w-full rounded-2xl p-6 sm:p-7 surface-panel ${
            error ? 'border-pink-400/55' : ''
          }`}
          noValidate
        >
          <div key={shakeKey} className={error ? 'animate-shake' : ''}>
            <label
              htmlFor="birthday-password-input"
              className="flex items-center gap-2 text-xs font-medium text-[#f0d8eb] mb-2 text-left"
            >
              <Lock className="w-3.5 h-3.5 text-[#f6d58e]" aria-hidden="true" />
              <span>Secret Password (case-sensitive)</span>
            </label>

            <div className="relative flex items-center">
              <input
                id="birthday-password-input"
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (error) setError(null);
                }}
                placeholder="Type your secret word..."
                autoComplete="off"
                autoFocus
                disabled={unlocking}
                className="w-full h-12 rounded-xl bg-[#13051f] border border-pink-300/30 px-4 pr-11 text-base text-white placeholder:text-[#a88aad] focus:outline-none focus:border-[#f6d58e] focus:ring-2 focus:ring-[#f6d58e]/30 transition-colors"
                aria-invalid={Boolean(error)}
                aria-describedby={error ? 'password-error-msg' : undefined}
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute right-2.5 p-2 rounded-lg text-[#e0c6e0] hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#f6d58e]"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>

            {error && (
              <p
                id="password-error-msg"
                role="alert"
                className="mt-3 text-sm font-medium text-pink-200 bg-pink-500/18 border border-pink-400/35 rounded-xl px-3.5 py-2.5"
              >
                {error}
              </p>
            )}
          </div>

          <button
            type="submit"
            disabled={unlocking}
            className="mt-5 w-full h-12 rounded-xl font-semibold text-sm sm:text-base text-white btn-luxury flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer disabled:opacity-80"
          >
            {unlocking ? (
              <>
                <Sparkles className="w-4 h-4" aria-hidden="true" />
                <span>Unlocking Your Surprise...</span>
              </>
            ) : (
              <span>{GATE_BUTTON}</span>
            )}
          </button>
        </form>
      </main>
    </div>
  );
}
