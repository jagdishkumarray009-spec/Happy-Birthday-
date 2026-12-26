import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import {
  Music,
  Pause,
  Play,
  RotateCcw,
  SlidersHorizontal,
  Trash2,
  Upload,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { audioEngine, type MusicPlaybackSnapshot } from '../utils/audioEngine';
import { formatTime } from '../utils/birthdayLogic';

interface MusicToggleProps {
  onPlayingChange?: (playing: boolean) => void;
}

export function MusicToggle({ onPlayingChange }: MusicToggleProps) {
  const [snap, setSnap] = useState<MusicPlaybackSnapshot>(() => audioEngine.getSnapshot());
  const [panelOpen, setPanelOpen] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const unsub = audioEngine.subscribe((next) => {
      setSnap(next);
      onPlayingChange?.(next.isPlaying);
    });
    return unsub;
  }, [onPlayingChange]);

  const handleTogglePlay = () => {
    audioEngine.toggleMusic();
  };

  const handleUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadError(null);
    if (!file.type.startsWith('audio/')) {
      setUploadError('Please select a valid audio file (MP3, WAV, M4A, or OGG).');
      e.target.value = '';
      return;
    }
    setIsUploading(true);
    const ok = await audioEngine.uploadCustomTrack(file);
    setIsUploading(false);
    if (!ok) {
      setUploadError('Could not load this audio file. Try MP3 or WAV.');
    }
    e.target.value = '';
  };

  const effectiveEnd = snap.endTime > 0 ? snap.endTime : snap.duration;
  const startPct = snap.duration > 0 ? (snap.startTime / snap.duration) * 100 : 0;
  const endPct = snap.duration > 0 ? (effectiveEnd / snap.duration) * 100 : 100;
  const currentPct = snap.duration > 0 ? Math.min(100, (snap.currentTime / snap.duration) * 100) : 0;

  return (
    <div className="fixed top-4 right-4 z-[60] flex flex-col items-end gap-2">
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => setPanelOpen((v) => !v)}
          aria-expanded={panelOpen}
          aria-label="Open music upload and timeline settings"
          className="h-11 px-3.5 rounded-full flex items-center gap-2 text-xs sm:text-sm font-medium text-[#fff6fa] bg-[#1f0930]/92 border border-[#f0b7ad]/35 shadow-lg hover:border-[#f6d58e]/70 hover:bg-[#311048] transition-colors cursor-pointer whitespace-nowrap shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#f6d58e]"
        >
          <SlidersHorizontal className="w-4 h-4 text-[#f6d58e]" aria-hidden="true" />
          <span className="hidden sm:inline">Song &amp; Timeline</span>
        </button>

        <button
          type="button"
          onClick={handleTogglePlay}
          aria-label={snap.isPlaying ? 'Turn birthday music off' : 'Turn birthday music on'}
          aria-pressed={snap.isPlaying}
          className="h-11 px-4 rounded-full flex items-center gap-2.5 text-xs sm:text-sm font-medium text-[#fff6fa] bg-[#1f0930]/92 border border-[#f0b7ad]/35 shadow-lg hover:border-[#f6d58e]/70 hover:bg-[#311048] transition-colors cursor-pointer whitespace-nowrap shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#f6d58e]"
        >
          {snap.isPlaying ? (
            <>
              <Volume2 className="w-4 h-4 text-[#f6d58e]" aria-hidden="true" />
              <span>Music On</span>
              <span className="flex items-end gap-[2px] h-3" aria-hidden="true">
                <span className="w-[2px] h-full bg-[#f6d58e] rounded-full origin-bottom" style={{ animation: 'eqBar 0.7s ease-in-out infinite' }} />
                <span className="w-[2px] h-full bg-[#f472b6] rounded-full origin-bottom" style={{ animation: 'eqBar 0.55s ease-in-out 0.15s infinite' }} />
                <span className="w-[2px] h-full bg-[#f6d58e] rounded-full origin-bottom" style={{ animation: 'eqBar 0.8s ease-in-out 0.3s infinite' }} />
              </span>
            </>
          ) : (
            <>
              <VolumeX className="w-4 h-4 text-[#d8bfd8]" aria-hidden="true" />
              <span>Music Off</span>
            </>
          )}
        </button>
      </div>

      {/* Expandable Custom Music & Timeline Studio */}
      {panelOpen && (
        <div
          role="dialog"
          aria-label="Birthday music uploader and timeline adjuster"
          className="w-[calc(100vw-2rem)] max-w-[360px] rounded-2xl p-5 bg-[#1b082c]/96 border border-[#f0b7ad]/35 shadow-2xl text-left"
          data-testid="music-studio-panel"
        >
          <div className="flex items-center justify-between gap-2 mb-4">
            <div className="flex items-center gap-2 min-w-0">
              <Music className="w-4 h-4 text-[#f6d58e] shrink-0" aria-hidden="true" />
              <h3 className="font-display text-lg font-semibold text-[#fff3fa] truncate">
                Birthday Music Studio
              </h3>
            </div>
            <button
              type="button"
              onClick={() => setPanelOpen(false)}
              aria-label="Close music studio"
              className="w-8 h-8 rounded-lg flex items-center justify-center text-[#d8bfd8] hover:text-white hover:bg-white/10 cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <input
            ref={fileInputRef}
            id="custom-birthday-music-input"
            type="file"
            accept="audio/*"
            onChange={handleUpload}
            className="sr-only"
          />

          <div className="rounded-xl bg-[#12041e] border border-[#f0b7ad]/20 p-3.5 mb-4">
            <p className="text-[11px] uppercase tracking-[0.14em] text-[#cbb0cf] mb-1">
              Active Track
            </p>
            <p className="text-sm font-medium text-[#fff4fb] truncate">
              {snap.hasCustomTrack && snap.trackName
                ? snap.trackName
                : 'Built-in Happy Birthday Melody'}
            </p>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={isUploading}
                className="h-9 px-3.5 rounded-lg text-xs font-semibold text-white btn-luxury flex items-center gap-1.5 cursor-pointer whitespace-nowrap disabled:opacity-60"
              >
                <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{isUploading ? 'Loading...' : snap.hasCustomTrack ? 'Change Song' : 'Upload Music'}</span>
              </button>

              {snap.hasCustomTrack && (
                <button
                  type="button"
                  onClick={() => audioEngine.removeCustomTrack()}
                  className="h-9 px-3 rounded-lg text-xs font-medium text-pink-200 border border-pink-400/30 hover:bg-pink-500/20 flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                >
                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Use Default</span>
                </button>
              )}
            </div>
          </div>

          {uploadError && (
            <p role="alert" className="mb-3 text-xs text-pink-200 bg-pink-500/18 border border-pink-400/35 rounded-lg px-3 py-2">
              {uploadError}
            </p>
          )}

          {snap.hasCustomTrack ? (
            <div className="space-y-4">
              {/* Live timeline scrubber */}
              <div>
                <div className="flex items-center justify-between text-xs text-[#e3cfe5] mb-1.5 tabular-nums">
                  <span>Current Timeline</span>
                  <span>
                    {formatTime(snap.currentTime)} / {formatTime(snap.duration)}
                  </span>
                </div>
                <div className="relative h-2 rounded-full bg-white/12 mb-1 overflow-hidden">
                  <div
                    className="absolute top-0 bottom-0 bg-[#f6d58e]/30"
                    style={{ left: `${startPct}%`, width: `${Math.max(0, endPct - startPct)}%` }}
                  />
                  <div
                    className="absolute top-0 bottom-0 left-0 bg-gradient-to-r from-[#f472b6] to-[#f6d58e]"
                    style={{ width: `${currentPct}%` }}
                  />
                </div>
                <label htmlFor="music-seek-slider" className="sr-only">
                  Seek song position
                </label>
                <input
                  id="music-seek-slider"
                  type="range"
                  min={0}
                  max={snap.duration > 0 ? snap.duration : 100}
                  step={0.1}
                  value={Math.min(snap.currentTime, snap.duration > 0 ? snap.duration : 100)}
                  onChange={(e) => audioEngine.seek(Number(e.target.value))}
                  className="w-full accent-[#f6d58e] cursor-pointer"
                />
              </div>

              {/* Trim Start / End controls */}
              <div className="grid grid-cols-2 gap-3 pt-1">
                <div>
                  <label
                    htmlFor="music-trim-start"
                    className="flex items-center justify-between text-xs text-[#e0cae2] mb-1 tabular-nums"
                  >
                    <span>Start At</span>
                    <span className="text-[#f6d58e] font-medium">{formatTime(snap.startTime)}</span>
                  </label>
                  <input
                    id="music-trim-start"
                    type="range"
                    min={0}
                    max={Math.max(0, snap.duration - 1)}
                    step={0.5}
                    value={snap.startTime}
                    onChange={(e) => audioEngine.setTimelineRange(Number(e.target.value), snap.endTime)}
                    className="w-full accent-[#f472b6] cursor-pointer"
                  />
                </div>
                <div>
                  <label
                    htmlFor="music-trim-end"
                    className="flex items-center justify-between text-xs text-[#e0cae2] mb-1 tabular-nums"
                  >
                    <span>End At</span>
                    <span className="text-[#f6d58e] font-medium">{formatTime(effectiveEnd)}</span>
                  </label>
                  <input
                    id="music-trim-end"
                    type="range"
                    min={Math.min(snap.duration, snap.startTime + 1)}
                    max={snap.duration > 0 ? snap.duration : 100}
                    step={0.5}
                    value={effectiveEnd}
                    onChange={(e) => audioEngine.setTimelineRange(snap.startTime, Number(e.target.value))}
                    className="w-full accent-[#f472b6] cursor-pointer"
                  />
                </div>
              </div>

              {/* Quick playback actions */}
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleTogglePlay}
                  className="flex-1 h-9 rounded-lg text-xs font-semibold btn-gold flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  {snap.isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                  <span>{snap.isPlaying ? 'Pause' : 'Play Clip'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => audioEngine.restartClip()}
                  aria-label="Restart from trim start"
                  className="h-9 px-3 rounded-lg text-xs font-medium btn-ghost-luxury flex items-center gap-1.5 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5 text-[#f6d58e]" />
                  <span>Replay</span>
                </button>
              </div>
            </div>
          ) : (
            <p className="text-xs text-[#d6bdd9] leading-relaxed mb-3">
              Upload your favorite MP3, M4A, or WAV birthday song. It saves in this browser, auto-starts when the website opens, and lets you adjust the exact start/end timeline.
            </p>
          )}

          {/* Volume & Auto-Start controls */}
          <div className="mt-4 pt-3.5 border-t border-white/10 space-y-3">
            <div>
              <label
                htmlFor="music-volume-slider"
                className="flex items-center justify-between text-xs text-[#e0cae2] mb-1 tabular-nums"
              >
                <span>Volume</span>
                <span>{Math.round(snap.volume * 100)}%</span>
              </label>
              <input
                id="music-volume-slider"
                type="range"
                min={0}
                max={1}
                step={0.01}
                value={snap.volume}
                onChange={(e) => audioEngine.setVolume(Number(e.target.value))}
                className="w-full accent-[#f6d58e] cursor-pointer"
              />
            </div>

            {snap.hasCustomTrack && (
              <label className="flex items-center justify-between gap-3 text-xs text-[#e6d2e8] cursor-pointer">
                <span>Auto-start when website opens</span>
                <input
                  type="checkbox"
                  checked={snap.autoPlay}
                  onChange={(e) => audioEngine.setAutoPlay(e.target.checked)}
                  className="w-4 h-4 accent-[#f472b6] cursor-pointer"
                />
              </label>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
