/**
 * Giga Gallery — Secret Media Vault revealed when Buddy drags the nav bar out of bounds.
 *
 * Accessible modal overlay with:
 * - Curated list of safe uploaded gallery videos (resolved against BASE_URL)
 * - Full playback controls, prev/next switching, and clickable gallery strip
 * - Autoplay fallback button when browser autoplay policy pauses unmuted playback
 * - Escape key, close button, and backdrop click dismissal
 * - Body scroll lock & focus restoration on unmount/close
 */

import { useEffect, useRef, useState } from "react";
import { motion } from "motion/react";
import {
  ChevronLeft,
  ChevronRight,
  Film,
  Play,
  RotateCcw,
  X,
} from "lucide-react";
import { english } from "../foundation/language";
import { useDialogFocus } from "../foundation/useDialogFocus";

export interface GigaVideoItem {
  id: string;
  file: string;
  title: string;
  tag: string;
}

export const GIGA_GALLERY_VIDEOS: readonly GigaVideoItem[] = [
  {
    id: "weed-whacker",
    file: "YTSave.to_YouTube_Media_ZwVnDE2Jc20_Weed-Whacker-Media-Pending-Approval_001_720p_29506e9d.mp4",
    title: "Weed Whacker · Media Pending Approval",
    tag: "Pending Approval",
  },
  {
    id: "five-more-minutes",
    file: "youtube-DKU1-eMDb4s.2b3ca31c_3609c8b9.mp4",
    title: "5 More Minutes (Pending Approval)",
    tag: "Pending Approval",
  },
  {
    id: "throne-pending",
    file: "youtube-0LSA11AtQt8.1ca523e9_229b93b3.mp4",
    title: "Throne · Media Pending Approval",
    tag: "Pending Approval",
  },
  {
    id: "pudgy-pigeons",
    file: "YTSave.to_YouTube_Media_4rGx4uzOUQs_giga-and-the-colorful-pudgy-pigeons_001_480p_41f70048.mp4",
    title: "Giga & the Colorful Pudgy Pigeons",
    tag: "Giga Classic",
  },
  {
    id: "random-raisin",
    file: "giga_eating_random_raisin_444cba37.mp4",
    title: "Giga Eating Random Raisin",
    tag: "Giga Classic",
  },
  {
    id: "evil-squirrel",
    file: "YTSave.to_Shorts_Media_ExB3kAfv4jg_evil-squirrel_001_480p_3712eb56.mp4",
    title: "Evil Squirrel",
    tag: "Shorts",
  },
  {
    id: "jetpack-2015",
    file: "Download__3__cc64dbde_6bdfb64f.mp4",
    title: "POV: 2015 Jetpack Masterpiece",
    tag: "Archive",
  },
  {
    id: "ragdoll-chaos",
    file: "Download__2__af76e206_b9a2f658.mp4",
    title: "Ragdoll Physics Chaos",
    tag: "Archive",
  },
  {
    id: "honeycomb-asmr",
    file: "Character_matching_video_choreog__086ef62c_5816f934.mp4",
    title: "Crunch & Honeycomb ASMR",
    tag: "Choreography",
  },
  {
    id: "fridge-spider",
    file: "Man_screaming_at_spider_e8658d6c_c589cfe0.mp4",
    title: "Fridge Spider Surprise",
    tag: "Archive",
  },
];

function resolveAssetUrl(file: string): string {
  const base = import.meta.env.BASE_URL || "/";
  return `${base.replace(/\/?$/, "/")}assets/aistudio/${file}`;
}

export interface GigaGalleryOverlayProps {
  open: boolean;
  reducedMotion?: boolean;
  onClose: () => void;
}

export default function GigaGalleryOverlay({
  open,
  reducedMotion = false,
  onClose,
}: GigaGalleryOverlayProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [autoplayBlocked, setAutoplayBlocked] = useState(false);
  const [videoError, setVideoError] = useState(false);

  const closeBtnRef = useRef<HTMLButtonElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);

  // Focus starts on Close, Tab stays inside the gallery, and focus returns to the opener on close.
  useDialogFocus(dialogRef, { open, initial: closeBtnRef });

  const active = GIGA_GALLERY_VIDEOS[activeIndex] ?? GIGA_GALLERY_VIDEOS[0];
  const videoSrc = resolveAssetUrl(active.file);

  // Lock body scroll while open (focus is handled by useDialogFocus above)
  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
      } else if (e.key === "ArrowRight") {
        setActiveIndex((i) => (i + 1) % GIGA_GALLERY_VIDEOS.length);
      } else if (e.key === "ArrowLeft") {
        setActiveIndex(
          (i) => (i - 1 + GIGA_GALLERY_VIDEOS.length) % GIGA_GALLERY_VIDEOS.length,
        );
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = prevOverflow;
    };
  }, [open, onClose]);

  // Attempt graceful playback when active video changes
  useEffect(() => {
    if (!open) return;
    setVideoError(false);
    setAutoplayBlocked(false);
    const el = videoRef.current;
    if (!el) return;
    try {
      const playPromise = el.play();
      if (playPromise && typeof playPromise.catch === "function") {
        playPromise.catch(() => {
          setAutoplayBlocked(true);
        });
      }
    } catch {
      setAutoplayBlocked(true);
    }
  }, [open, activeIndex]);

  if (!open) return null;

  const handlePrev = () => {
    setActiveIndex(
      (i) => (i - 1 + GIGA_GALLERY_VIDEOS.length) % GIGA_GALLERY_VIDEOS.length,
    );
  };

  const handleNext = () => {
    setActiveIndex((i) => (i + 1) % GIGA_GALLERY_VIDEOS.length);
  };

  const handleManualPlay = () => {
    setAutoplayBlocked(false);
    setVideoError(false);
    const el = videoRef.current;
    if (!el) return;
    el.play().catch(() => {
      setAutoplayBlocked(true);
    });
  };

  return (
    <motion.div
      ref={dialogRef}
      className="b2-egg-backdrop"
      data-testid="giga-gallery-overlay"
      role="dialog"
      aria-modal="true"
      aria-label="Giga Gallery"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: reducedMotion ? 0.1 : 0.2 }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <motion.div
        className="b2-egg-stage b2-giga-stage"
        initial={reducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.94, y: 14 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={reducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: 10 }}
        transition={{ duration: reducedMotion ? 0.1 : 0.24, ease: [0.22, 1, 0.36, 1] }}
      >
        <header className="b2-egg-head">
          <div className="b2-giga-title-wrap">
            <Film size={16} aria-hidden="true" />
            <h2 className="b2-egg-title">
              Giga Gallery · {activeIndex + 1}/{GIGA_GALLERY_VIDEOS.length}
            </h2>
          </div>
          <div className="b2-egg-actions">
            <button
              type="button"
              className="b2-egg-btn"
              onClick={handlePrev}
              aria-label={english ? "Previous video" : "Video trước"}
            >
              <ChevronLeft size={16} aria-hidden="true" />
            </button>
            <button
              type="button"
              className="b2-egg-btn"
              onClick={handleNext}
              aria-label={english ? "Next video" : "Video tiếp theo"}
            >
              <ChevronRight size={16} aria-hidden="true" />
            </button>
            <button
              ref={closeBtnRef}
              type="button"
              className="b2-egg-btn b2-egg-close"
              onClick={onClose}
              aria-label={english ? "Close Giga Gallery" : "Đóng Giga Gallery"}
            >
              <X size={16} aria-hidden="true" />
              <span>{english ? "Close" : "Đóng"}</span>
            </button>
          </div>
        </header>

        <div className="b2-giga-body">
          {/* Active Video Stage */}
          <div className="b2-egg-video-wrap">
            {videoError ? (
              <div className="b2-egg-fallback">
                <p>
                  {english
                    ? "Could not load this clip right now."
                    : "Không thể phát đoạn video này lúc này."}
                </p>
                <button
                  type="button"
                  className="b2-egg-btn b2-egg-close"
                  onClick={() => {
                    setVideoError(false);
                    videoRef.current?.load();
                  }}
                >
                  <RotateCcw size={15} aria-hidden="true" />
                  <span>{english ? "Retry" : "Thử lại"}</span>
                </button>
              </div>
            ) : (
              <>
                <video
                  key={active.id}
                  ref={videoRef}
                  className="b2-egg-video"
                  src={videoSrc}
                  controls
                  playsInline
                  preload="metadata"
                  onPlay={() => setAutoplayBlocked(false)}
                  onError={() => setVideoError(true)}
                />
                {autoplayBlocked && (
                  <button
                    type="button"
                    className="b2-egg-play-overlay"
                    onClick={handleManualPlay}
                  >
                    <Play size={18} aria-hidden="true" />
                    <span>{english ? "Play clip" : "Phát video"}</span>
                  </button>
                )}
              </>
            )}
          </div>

          {/* Active Video Caption */}
          <div className="b2-giga-now-playing">
            <span className="b2-giga-tag">{active.tag}</span>
            <strong className="b2-giga-caption">{active.title}</strong>
          </div>

          {/* Clickable Video Playlist */}
          <div
            className="b2-giga-grid"
            role="listbox"
            aria-label="Giga Gallery videos"
          >
            {GIGA_GALLERY_VIDEOS.map((item, idx) => {
              const selected = idx === activeIndex;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="option"
                  aria-selected={selected}
                  data-testid={`giga-video-${item.id}`}
                  className={`b2-giga-item ${selected ? "is-active" : ""}`}
                  onClick={() => setActiveIndex(idx)}
                >
                  <span className="b2-giga-num">
                    {String(idx + 1).padStart(2, "0")}
                  </span>
                  <span className="b2-giga-item-meta">
                    <span className="b2-giga-item-title">{item.title}</span>
                    <span className="b2-giga-item-tag">{item.tag}</span>
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <footer className="b2-egg-foot">
          {english
            ? "Use ← / → to switch clips · Press Esc to return to Focus Buddy"
            : "Dùng phím ← / → để chuyển video · Nhấn Esc để quay lại Focus Buddy"}
        </footer>
      </motion.div>
    </motion.div>
  );
}
