import { useEffect, useRef, useState, type CSSProperties } from "react";
import {
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  FileText,
  Image as ImageIcon,
  Images,
  Sparkles,
  X,
} from "lucide-react";
import {
  CAMPAIGN_MEDIA,
  SURVEY_URL,
  campaignImgProps,
  getCampaignAsset,
  type CampaignAsset,
  type CampaignCategory,
} from "./campaignMedia";
import { useDialogFocus } from "./useDialogFocus";

export function CampaignImage({
  asset,
  className = "",
  eager = false,
  priority = false,
  sizes = "(max-width: 640px) 92vw, 420px",
}: {
  asset: CampaignAsset;
  className?: string;
  eager?: boolean;
  /** Above-the-fold hero image: ask the browser to fetch it first. */
  priority?: boolean;
  /** Rendered width, for picking the right file from srcset. */
  sizes?: string;
}) {
  const [failed, setFailed] = useState(false);
  const title = asset.titleVi;
  if (failed) {
    return (
      <div className={`campaign-img-fallback ${className}`} role="img" aria-label={title}>
        <ImageIcon size={24} aria-hidden="true" />
        <span>{title}</span>
      </div>
    );
  }
  return (
    <img
      {...campaignImgProps(asset.file, sizes)}
      alt={title}
      loading={eager || priority ? "eager" : "lazy"}
      fetchPriority={priority ? "high" : undefined}
      decoding="async"
      referrerPolicy="no-referrer"
      className={className}
      // Thumbnail classes read this to keep an off-centre subject in frame.
      style={asset.focus ? ({ "--campaign-focus": asset.focus } as CSSProperties) : undefined}
      onError={() => setFailed(true)}
    />
  );
}

export function CampaignLightbox({
  items,
  index,
  onClose,
  onIndex,
}: {
  items: readonly CampaignAsset[];
  index: number;
  onClose: () => void;
  onIndex: (next: number) => void;
}) {
  const current = items[index] ?? items[0];
  const dialogRef = useRef<HTMLDivElement>(null);
  useDialogFocus(dialogRef);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      else if (e.key === "ArrowRight") onIndex((index + 1) % items.length);
      else if (e.key === "ArrowLeft")
        onIndex((index - 1 + items.length) % items.length);
    };
    document.addEventListener("keydown", onKey);
    const old = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = old;
    };
  }, [index, items.length, onClose, onIndex]);

  const title = current.titleVi;
  const caption = current.captionVi;

  return (
    <div
      ref={dialogRef}
      className="campaign-lightbox-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="campaign-lightbox">
        <header className="campaign-lightbox-head">
          <div>
            <strong>{title}</strong>
            <span>
              {index + 1} / {items.length}
            </span>
          </div>
          <button
            type="button"
            className="icon-button"
            aria-label="Đóng xem ảnh"
            onClick={onClose}
          >
            <X size={20} />
          </button>
        </header>
        <div className="campaign-lightbox-stage">
          {items.length > 1 && (
            <button
              type="button"
              className="campaign-lightbox-nav prev"
              aria-label="Ảnh trước"
              onClick={() => onIndex((index - 1 + items.length) % items.length)}
            >
              <ChevronLeft size={22} />
            </button>
          )}
          <CampaignImage asset={current} className="campaign-lightbox-img" eager sizes="100vw" />
          {items.length > 1 && (
            <button
              type="button"
              className="campaign-lightbox-nav next"
              aria-label="Ảnh tiếp theo"
              onClick={() => onIndex((index + 1) % items.length)}
            >
              <ChevronRight size={22} />
            </button>
          )}
        </div>
        <footer className="campaign-lightbox-foot">
          <p>{caption}</p>
          {current.href && (
            <a
              href={current.href}
              target="_blank"
              rel="noopener noreferrer"
              className="button primary"
            >
              <ExternalLink size={15} />
              Mở phiếu khảo sát
            </a>
          )}
        </footer>
      </div>
    </div>
  );
}

/** Single editorial poster/photo spotlight reusable on subpages (Challenges, Progress, Missions, Discussion). */
export function CampaignFigureCard({
  assetId,
  compact = false,
  imageSizes = "(max-width: 640px) 40vw, 160px",
}: {
  assetId: string;
  compact?: boolean;
  /** `sizes` for the poster image; pages that show it larger pass their own. */
  imageSizes?: string;
}) {
  const [open, setOpen] = useState(false);
  const asset = getCampaignAsset(assetId);
  const title = asset.titleVi;
  const caption = asset.captionVi;

  return (
    <>
      <figure
        className={`campaign-figure-card${compact ? " compact" : ""}${asset.aspect === "wide" ? " is-wide" : ""}`}
      >
        <button
          type="button"
          className="campaign-figure-trigger"
          onClick={() => setOpen(true)}
          aria-label={`Xem lớn ${title}`}
        >
          <CampaignImage asset={asset} className="campaign-figure-img" sizes={imageSizes} />
        </button>
        <figcaption>
                    <strong className="campaign-figure-title">{title}</strong>
          <p>{caption}</p>
          <div className="campaign-figure-actions">
            <button
              type="button"
              className="text-link"
              onClick={() => setOpen(true)}
            >
              Xem ảnh rõ nét
            </button>
            {asset.href && (
              <a
                href={asset.href}
                target="_blank"
                rel="noopener noreferrer"
                className="text-link"
              >
                Tham gia khảo sát{" "}
                <ExternalLink size={13} />
              </a>
            )}
          </div>
        </figcaption>
      </figure>
      {open && (
        <CampaignLightbox
          items={[asset]}
          index={0}
          onClose={() => setOpen(false)}
          onIndex={() => {}}
        />
      )}
    </>
  );
}

/** Text link that opens one original campaign poster in the lightbox. */
export function CampaignPosterLink({ assetId }: { assetId: string }) {
  const [open, setOpen] = useState(false);
  const poster = getCampaignAsset(assetId);
  return (
    <>
      <button type="button" className="text-link campaign-poster-link" onClick={() => setOpen(true)}>
        <ImageIcon size={13} aria-hidden="true" />
        {`Áp phích gốc của chiến dịch: ${poster.titleVi}`}
      </button>
      {open && (
        <CampaignLightbox
          items={[poster]}
          index={0}
          onClose={() => setOpen(false)}
          onIndex={() => {}}
        />
      )}
    </>
  );
}

/**
 * Hero photo for a solution page: a wide campaign photo cropped to its subject
 * (the lightbox shows it whole), with the original poster one click away.
 */
export function CampaignHeroPhoto({
  assetId,
  posterId,
  sizes = "(max-width: 760px) 92vw, 440px",
}: {
  assetId: string;
  posterId?: string;
  sizes?: string;
}) {
  const [open, setOpen] = useState(false);
  const asset = getCampaignAsset(assetId);
  const title = asset.titleVi;
  return (
    <figure className="campaign-hero-photo">
      <button
        type="button"
        className="campaign-hero-photo-media"
        onClick={() => setOpen(true)}
        aria-label={`Xem toàn ảnh: ${title}`}
      >
        <CampaignImage asset={asset} className="campaign-hero-photo-img" priority sizes={sizes} />
      </button>
      {posterId && (
        <figcaption>
          <CampaignPosterLink assetId={posterId} />
        </figcaption>
      )}
      {open && (
        <CampaignLightbox
          items={[asset]}
          index={0}
          onClose={() => setOpen(false)}
          onIndex={() => {}}
        />
      )}
    </figure>
  );
}

/** Full-clarity institutional campaign banner positioned at the very top of the page. */
const BANNER_KEY = "focus-buddy-campaign-banner-hidden-v1";
const BANNER_EVENT = "focus-buddy-campaign-banner";
function bannerHidden() {
  try {
    return localStorage.getItem(BANNER_KEY) === "1";
  } catch {
    return false;
  }
}
/** Shared show/hide state for the campaign banner (saved on this device). */
export function useCampaignBanner() {
  const [hidden, setHidden] = useState(bannerHidden);
  useEffect(() => {
    const sync = () => setHidden(bannerHidden());
    window.addEventListener(BANNER_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(BANNER_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);
  const set = (next: boolean) => {
    try {
      if (next) localStorage.setItem(BANNER_KEY, "1");
      else localStorage.removeItem(BANNER_KEY);
    } catch {
      /* Still applies for this visit. */
    }
    setHidden(next);
    window.dispatchEvent(new Event(BANNER_EVENT));
  };
  return { hidden, hide: () => set(true), show: () => set(false) };
}

export function TopCampaignBanner() {
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);
  const { hidden, hide } = useCampaignBanner();
  const banner = getCampaignAsset("banner-yard");
  // The lightbox browses the whole catalogue, starting at the banner.
  const bannerIndex = Math.max(0, CAMPAIGN_MEDIA.indexOf(banner));
  const title = banner.titleVi;
  if (hidden) return null;

  return (
    <>
      <section
        className="site-top-banner"
        aria-label="Biểu ngữ chiến dịch Popcorn Brain Reset của Trường THCS Đồng Giao"
      >
        <button
          type="button"
          className="site-top-banner-close icon-button"
          onClick={hide}
          aria-label="Ẩn biểu ngữ chiến dịch"
          title="Ẩn biểu ngữ (có thể hiện lại ở cuối trang)"
        >
          <X size={16} />
        </button>
        <div className="site-top-banner-inner">
          <button
            type="button"
            className="site-top-banner-media"
            onClick={() => setLightboxIdx(bannerIndex)}
            aria-label={`Xem toàn màn hình: ${title}`}
          >
            <CampaignImage asset={banner} className="site-top-banner-img" sizes="(max-width: 640px) 92vw, 420px" />
          </button>
          <div className="site-top-banner-copy">
            <p className="site-top-banner-title">
              Popcorn Brain Reset — Giảm sao nhãng, tăng tập trung, làm chủ công nghệ
            </p>
            <p className="site-top-banner-desc">
              Không gian rèn luyện nhịp học sâu, giảm thói quen lướt ngắn và xây dựng phương pháp tự học chủ động cho học sinh THCS.
            </p>
            <div className="site-top-banner-actions">
              <a
                href={SURVEY_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="site-top-banner-link primary"
              >
                <span>Tham gia khảo sát</span>
                <ExternalLink size={13} aria-hidden="true" />
              </a>
              <button
                type="button"
                className="site-top-banner-link"
                onClick={() => setLightboxIdx(bannerIndex)}
              >
                <Images size={13} aria-hidden="true" />
                <span>Xem toàn ảnh</span>
              </button>
            </div>
          </div>
        </div>
      </section>
      {lightboxIdx !== null && (
        <CampaignLightbox
          items={CAMPAIGN_MEDIA}
          index={lightboxIdx}
          onClose={() => setLightboxIdx(null)}
          onIndex={setLightboxIdx}
        />
      )}
    </>
  );
}

const countOf = (category: CampaignCategory) =>
  CAMPAIGN_MEDIA.filter((item) => item.category === category).length;

/** Dan Tri inspired editorial gallery strip on Dashboard featuring THCS Dong Giao campaign & student photos. */
export default function CampaignShowcase() {
  const [filter, setFilter] = useState<"all" | CampaignCategory>("all");
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const banner = useCampaignBanner();

  const survey = getCampaignAsset("survey-popcorn");
  const secondaryGuides = [
    getCampaignAsset("card-what-to-know"),
    getCampaignAsset("card-reset-guide"),
  ];
  // Posters and printed forms are listed as documents: the lightbox shows each in full.
  const campaignDocs = [
    "poster-20min-golden",
    "poster-detox",
    "poster-three-pillars",
    "poster-digital-footprint",
    "poster-fanpage-launch",
    "family-digital-rules",
    "focused-study-pledge",
  ].map(getCampaignAsset);
  const studentStories = [
    getCampaignAsset("students-standee-1"),
    getCampaignAsset("students-standee-3"),
    getCampaignAsset("students-standee-4"),
  ];

  const galleryItems =
    filter === "all"
      ? CAMPAIGN_MEDIA
      : CAMPAIGN_MEDIA.filter((item) => item.category === filter);

  const openAsset = (asset: CampaignAsset) => {
    const idx = CAMPAIGN_MEDIA.findIndex((item) => item.id === asset.id);
    setLightboxIndex(idx >= 0 ? idx : 0);
  };

  return (
    <section
      className="campaign-editorial"
      aria-label="Chiến dịch Popcorn Brain Reset của Trường THCS Đồng Giao"
    >
      <div className="campaign-editorial-head">
        <div>
          <h2>
            Chiến dịch Popcorn Brain Reset cùng học sinh Đồng Giao
          </h2>
        </div>
        <div className="campaign-editorial-actions">
          {banner.hidden && (
            <button
              type="button"
              className="button secondary campaign-gallery-btn"
              onClick={banner.show}
            >
              <Sparkles size={15} />
              Hiện lại biểu ngữ
            </button>
          )}
          <button
            type="button"
            className="button secondary campaign-gallery-btn"
            onClick={() => setLightboxIndex(0)}
          >
            <Images size={15} />
            {`Xem trọn bộ ${CAMPAIGN_MEDIA.length} ảnh & áp phích`}
          </button>
        </div>
      </div>

      <div className="campaign-editorial-grid">
        <div className="campaign-lead-col">
          <article className="campaign-story-card campaign-survey-card">
            <button
              type="button"
              className="campaign-thumb-btn"
              onClick={() => openAsset(survey)}
            >
              <CampaignImage asset={survey} className="campaign-thumb-img" sizes="(max-width: 640px) 46vw, 260px" />
            </button>
            <div className="campaign-story-body">
              <h3>{survey.titleVi}</h3>
              <span className="campaign-meta-line">
                Dành cho học sinh, mất khoảng 3 phút
              </span>
              <p>{survey.captionVi}</p>
              <a
                href={SURVEY_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="button primary campaign-survey-cta"
              >
                Tham gia khảo sát ngay
                <ExternalLink size={14} />
              </a>
            </div>
          </article>

          <div className="campaign-subguides">
            {secondaryGuides.map((guide) => (
              <article key={guide.id} className="campaign-subguide-card">
                <button
                  type="button"
                  className="campaign-subguide-thumb"
                  onClick={() => openAsset(guide)}
                  aria-label={guide.titleVi}
                >
                  <CampaignImage asset={guide} className="campaign-thumb-img" sizes="(max-width: 640px) 46vw, 260px" />
                </button>
                <div className="campaign-subguide-copy">
                  <h4>{guide.titleVi}</h4>
                  <span className="campaign-meta-line">
                    Cẩm nang học sinh
                  </span>
                </div>
              </article>
            ))}
          </div>
        </div>

        <aside
          className="campaign-feed-col campaign-docs-col"
          aria-label="Áp phích và phiếu của chiến dịch"
        >
          <div className="campaign-feed-title">
            <h3>{"Áp phích & phiếu chiến dịch"}</h3>
            <span>
              {`${campaignDocs.length} tài liệu`}
            </span>
          </div>
          <div className="campaign-feed-list">
            {campaignDocs.map((doc) => (
              <button
                key={doc.id}
                type="button"
                className="campaign-feed-item campaign-doc-item"
                onClick={() => openAsset(doc)}
              >
                <div className="campaign-doc-icon" aria-hidden="true">
                  <FileText size={17} />
                </div>
                <div>
                  <strong>{doc.titleVi}</strong>
                  <span>{doc.captionVi}</span>
                </div>
              </button>
            ))}
          </div>
        </aside>

        <aside className="campaign-feed-col" aria-label="Hoạt động học sinh">
          <div className="campaign-feed-title">
            <h3>Khoảnh khắc tại trường</h3>
            <span>
              {`${studentStories.length} ảnh nổi bật`}
            </span>
          </div>
          <div className="campaign-feed-list">
            {studentStories.map((story) => (
              <button
                key={story.id}
                type="button"
                className="campaign-feed-item"
                onClick={() => openAsset(story)}
              >
                <CampaignImage asset={story} className="campaign-feed-img" sizes="(max-width: 640px) 92vw, 360px" />
                <div>
                  <strong>{story.titleVi}</strong>
                  <span>{story.captionVi}</span>
                </div>
              </button>
            ))}
          </div>
        </aside>
      </div>

      <div className="campaign-strip-bar">
        <div
          className="filter-tabs"
          role="group"
          aria-label="Lọc bộ sưu tập ảnh chiến dịch"
        >
          {(
            [
              ["all", `Tất cả (${CAMPAIGN_MEDIA.length})`],
              ["students", `Học sinh Đồng Giao (${countOf("students")})`],
              ["poster", `Áp phích chiến dịch (${countOf("poster")})`],
              ["guide", `Cẩm nang & Khảo sát (${countOf("guide")})`],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              className={`filter-tab${filter === id ? " active" : ""}`}
              aria-pressed={filter === id}
              onClick={() => setFilter(id)}
            >
              {label}
            </button>
          ))}
        </div>
        <div className="campaign-thumb-strip">
          {galleryItems.map((item) => (
            <button
              key={item.id}
              type="button"
              className="campaign-strip-tile"
              onClick={() => openAsset(item)}
              title={item.titleVi}
            >
              <CampaignImage asset={item} className="campaign-strip-img" sizes="(max-width: 640px) 60vw, 220px" />
              <span>{item.titleVi}</span>
            </button>
          ))}
        </div>
      </div>

      {lightboxIndex !== null && (
        <CampaignLightbox
          items={CAMPAIGN_MEDIA}
          index={lightboxIndex}
          onClose={() => setLightboxIndex(null)}
          onIndex={setLightboxIndex}
        />
      )}
    </section>
  );
}
