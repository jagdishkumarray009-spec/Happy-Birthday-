import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import { ChevronLeft, ChevronRight, ImagePlus, Trash2, X } from 'lucide-react';
import {
  FEATURED_BIRTHDAY_PHOTOS,
  createPhotoRecord,
  nextCarouselIndex,
  type BirthdayPhoto,
} from '../utils/birthdayLogic';
import {
  compressImageFile,
  loadStoredPhotos,
  saveStoredPhotos,
} from '../utils/photoStorage';

export function PhotoGallery() {
  const [photos, setPhotos] = useState<BirthdayPhoto[]>(() => loadStoredPhotos());
  const [activeIndex, setActiveIndex] = useState(0);
  const [lightboxPhoto, setLightboxPhoto] = useState<BirthdayPhoto | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    saveStoredPhotos(photos);
  }, [photos]);

  useEffect(() => {
    if (activeIndex >= photos.length && photos.length > 0) {
      setActiveIndex(photos.length - 1);
    }
  }, [activeIndex, photos.length]);

  useEffect(() => {
    if (!lightboxPhoto) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxPhoto(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [lightboxPhoto]);

  const handleFileSelect = async (e: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    setUploading(true);
    setUploadError(null);
    const added: BirthdayPhoto[] = [];

    for (const file of files) {
      if (!file.type.startsWith('image/')) {
        setUploadError('Please select valid image files (JPG, PNG, or WebP).');
        continue;
      }
      try {
        const dataUrl = await compressImageFile(file);
        const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
        added.push(createPhotoRecord(id, file.name, dataUrl));
      } catch {
        setUploadError('One of the selected images could not be processed.');
      }
    }

    if (added.length > 0) {
      setPhotos((prev) => [...prev, ...added]);
      setActiveIndex(photos.length);
    }

    setUploading(false);
    if (inputRef.current) inputRef.current.value = '';
  };

  const handleDeletePhoto = (id: string) => {
    setPhotos((prev) => prev.filter((p) => p.id !== id));
    if (lightboxPhoto?.id === id) setLightboxPhoto(null);
  };

  const handleStep = (delta: number) => {
    setActiveIndex((prev) => nextCarouselIndex(prev, photos.length, delta));
  };

  return (
    <section
      id="gallery"
      className="relative z-10 w-full max-w-6xl mx-auto px-4 sm:px-6 py-20 sm:py-28"
      data-testid="photo-gallery-section"
    >
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
        <div className="max-w-xl">
          <p className="text-xs sm:text-sm font-medium tracking-[0.18em] text-[#f6d58e] mb-3">
            Golden Memories
          </p>
          <h2 className="font-display text-3xl sm:text-5xl font-semibold luxury-gradient-text leading-tight mb-3">
            Archna&apos;s Photo Gallery
          </h2>
          <p className="text-sm sm:text-base text-[#e3cfe5] leading-relaxed">
            Add Archna&apos;s favorite moments to display them in glowing 3D rotating frames. Photos stay saved right in this browser.
          </p>
        </div>

        <div className="shrink-0">
          <input
            ref={inputRef}
            id="archna-photo-upload"
            type="file"
            accept="image/*"
            multiple
            onChange={handleFileSelect}
            className="sr-only"
          />
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            disabled={uploading}
            className="h-12 px-6 rounded-xl font-semibold text-sm sm:text-base text-white btn-luxury flex items-center gap-2 whitespace-nowrap cursor-pointer disabled:opacity-70"
          >
            <ImagePlus className="w-4 h-4" aria-hidden="true" />
            <span>{uploading ? 'Adding Photos...' : 'Add Photos'}</span>
          </button>
        </div>
      </div>

      {uploadError && (
        <p
          role="alert"
          className="mb-6 text-sm text-pink-200 bg-pink-500/18 border border-pink-400/35 rounded-xl px-4 py-3"
        >
          {uploadError}
        </p>
      )}

      {photos.length === 0 ? (
        /* Graceful empty state — zero broken image placeholders */
        <div
          className="rounded-3xl surface-panel px-6 py-16 sm:py-20 text-center"
          data-testid="gallery-empty-state"
        >
          <div className="mx-auto mb-5 w-16 h-16 rounded-2xl bg-gradient-to-br from-pink-500/25 via-purple-500/25 to-amber-300/25 border border-[#f0b7ad]/35 flex items-center justify-center">
            <ImagePlus className="w-7 h-7 text-[#f6d58e]" aria-hidden="true" />
          </div>
          <h3 className="font-display text-2xl sm:text-3xl font-semibold text-[#fff3fa] mb-2">
            No Photos Added Yet
          </h3>
          <p className="text-sm sm:text-base text-[#d9c1dc] max-w-md mx-auto mb-7 leading-relaxed">
            Upload favorite portraits, smiles, and celebrations to turn this gallery into a personal 3D memory showcase for Archna.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              className="h-11 px-6 rounded-xl font-medium text-sm btn-gold cursor-pointer whitespace-nowrap"
            >
              Choose First Photo
            </button>
            <button
              type="button"
              onClick={() => setPhotos([...FEATURED_BIRTHDAY_PHOTOS])}
              className="h-11 px-5 rounded-xl font-medium text-sm btn-ghost-luxury cursor-pointer whitespace-nowrap"
            >
              Show Birthday Girl Photos
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-10">
          {/* 3D Spotlight Carousel Stage */}
          {photos.length > 1 && (
            <div className="flex items-center justify-between gap-4">
              <p className="text-xs sm:text-sm text-[#e0cae2] tabular-nums">
                Showing {activeIndex + 1} of {photos.length} memories
              </p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleStep(-1)}
                  aria-label="Previous photo"
                  className="w-10 h-10 rounded-xl btn-ghost-luxury flex items-center justify-center cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => handleStep(1)}
                  aria-label="Next photo"
                  className="w-10 h-10 rounded-xl btn-ghost-luxury flex items-center justify-center cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          <div
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-7"
            style={{ perspective: '1200px' }}
            data-testid="gallery-grid"
          >
            {photos.map((photo, idx) => {
              const isSpotlight = idx === activeIndex;
              const angleOffset = idx % 2 === 0 ? -3.5 : 3.5;
              return (
                <article
                  key={photo.id}
                  className={`gallery-frame-3d group relative rounded-2xl p-3 bg-[#1e0a2f]/90 border transition-shadow ${
                    isSpotlight
                      ? 'border-[#f6d58e]/65 shadow-[0_24px_56px_-18px_rgba(246,213,142,0.34)]'
                      : 'border-[#f0b7ad]/25 shadow-[0_20px_48px_-22px_rgba(0,0,0,0.7)]'
                  }`}
                  style={{
                    transform: isSpotlight
                      ? 'perspective(1100px) rotateY(0deg) translateZ(14px)'
                      : `perspective(1100px) rotateY(${angleOffset}deg) rotateX(1deg)`,
                  }}
                >
                  <button
                    type="button"
                    onClick={() => {
                      setActiveIndex(idx);
                      setLightboxPhoto(photo);
                    }}
                    className="block w-full aspect-[4/5] rounded-xl overflow-hidden bg-[#140520] cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#f6d58e]"
                    aria-label={`View ${photo.title}`}
                  >
                    <img
                      src={photo.dataUrl}
                      alt={photo.title}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover object-[50%_28%] transition-transform duration-500 group-hover:scale-105"
                    />
                  </button>

                  <div className="flex items-center justify-between gap-2 pt-3 px-1 pb-0.5">
                    <div className="min-w-0">
                      <h3 className="text-sm font-semibold text-[#fff3fa] truncate">
                        {photo.title}
                      </h3>
                      <p className="text-xs text-[#ccb2d0] truncate">{photo.caption}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDeletePhoto(photo.id)}
                      aria-label={`Remove ${photo.title}`}
                      className="shrink-0 w-9 h-9 rounded-lg flex items-center justify-center text-[#d8bfd8] hover:text-pink-200 hover:bg-pink-500/20 transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      )}

      {/* Lightbox Modal */}
      {lightboxPhoto && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={lightboxPhoto.title}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/82 p-4 sm:p-8"
          onClick={() => setLightboxPhoto(null)}
        >
          <div
            className="relative max-w-4xl w-full rounded-2xl surface-panel p-3 sm:p-4"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setLightboxPhoto(null)}
              aria-label="Close photo preview"
              className="absolute top-3 right-3 z-10 w-10 h-10 rounded-full bg-[#1a0629]/90 border border-white/25 text-white flex items-center justify-center hover:border-[#f6d58e] cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
            <div className="w-full max-h-[75vh] overflow-hidden rounded-xl bg-[#100419] flex items-center justify-center">
              <img
                src={lightboxPhoto.dataUrl}
                alt={lightboxPhoto.title}
                referrerPolicy="no-referrer"
                className="max-h-[75vh] w-auto object-contain"
              />
            </div>
            <div className="pt-3 px-2 flex items-center justify-between gap-4">
              <div>
                <h3 className="font-display text-lg sm:text-xl text-[#fff3fa]">
                  {lightboxPhoto.title}
                </h3>
                <p className="text-xs sm:text-sm text-[#d9c1dc]">{lightboxPhoto.caption}</p>
              </div>
              <button
                type="button"
                onClick={() => handleDeletePhoto(lightboxPhoto.id)}
                className="h-9 px-3.5 rounded-lg text-xs font-medium text-pink-200 border border-pink-400/35 hover:bg-pink-500/20 flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Remove</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
