import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowUpRight, ChevronLeft, ChevronRight } from "lucide-react";
import { CampaignImage, CampaignLightbox } from "../foundation/CampaignShowcase";
import {
  CAMPAIGN_MEDIA,
  SURVEY_URL,
  campaignSize,
  type CampaignAsset,
  type CampaignCategory,
} from "../foundation/campaignMedia";
import { prefersLessMotion } from "../foundation/useHashTarget";
import { Segmented } from "../ui/Segmented";
import { useTurns } from "../ui/turns";

type Filter = "all" | CampaignCategory;
const FILTERS = [
  { id: "all", label: "Tất cả" },
  { id: "students", label: "Ảnh" },
  { id: "poster", label: "Áp phích" },
  { id: "guide", label: "Cẩm nang" },
] as const;
/** The launch in the schoolyard opens the wall. */
const FIRST = "banner-yard";
const WALL: readonly CampaignAsset[] = [
  ...CAMPAIGN_MEDIA.filter((item) => item.id === FIRST),
  ...CAMPAIGN_MEDIA.filter((item) => item.id !== FIRST),
];

/** The strip moves on to the next picture by itself after this long. */
const NEXT_MS = 3800;

/** Every campaign photo and poster at one height, whole and uncropped, in a strip that slides. */
export default function SchoolWall() {
  const [filter, setFilter] = useState<Filter>("all");
  const [shown, setShown] = useState<number | null>(null);
  const [edges, setEdges] = useState({ start: true, end: false });
  const strip = useRef<HTMLUListElement>(null);
  const items = filter === "all" ? WALL : WALL.filter((item) => item.category === filter);
  const close = useCallback(() => setShown(null), []);

  const measure = useCallback(() => {
    const el = strip.current;
    if (!el) return;
    setEdges({ start: el.scrollLeft < 8, end: el.scrollLeft + el.clientWidth > el.scrollWidth - 8 });
  }, []);
  useEffect(() => {
    strip.current?.scrollTo?.({ left: 0 });
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [filter, measure]);

  const slide = (way: 1 | -1) => {
    const el = strip.current;
    el?.scrollBy?.({ left: way * el.clientWidth * 0.72, behavior: prefersLessMotion() ? "auto" : "smooth" });
  };

  const wall = useRef<HTMLDivElement>(null);
  useTurns(wall, NEXT_MS, () => {
    const el = strip.current;
    if (!el) return;
    const end = el.scrollLeft + el.clientWidth > el.scrollWidth - 8;
    // To the first picture that starts right of where the strip stands now.
    const left = (node: Element) => node.getBoundingClientRect().left - (el.firstElementChild?.getBoundingClientRect().left ?? 0);
    const next = Array.from(el.children, left).find((x) => x > el.scrollLeft + 8);
    el.scrollTo?.({ left: end ? 0 : (next ?? 0), behavior: "smooth" });
  });

  return (
    <div className="wall" ref={wall} data-still="">
      <div className="ui-wrap wall-bar">
        <Segmented label="Lọc ảnh" value={filter} options={FILTERS} onChange={setFilter} />
        <div className="wall-nav">
          <button type="button" aria-label="Ảnh phía trước" disabled={edges.start} onClick={() => slide(-1)}>
            <ChevronLeft size={22} aria-hidden="true" />
          </button>
          <button type="button" aria-label="Ảnh phía sau" disabled={edges.end} onClick={() => slide(1)}>
            <ChevronRight size={22} aria-hidden="true" />
          </button>
        </div>
      </div>
      <ul className="wall-strip" ref={strip} onScroll={measure} key={filter} tabIndex={0} aria-label="Ảnh và áp phích của chiến dịch">
        {items.map((asset, i) => {
          const size = campaignSize(asset.file);
          return (
            <li key={asset.id}>
              <button
                type="button"
                onClick={() => setShown(i)}
                aria-label={`Xem lớn: ${asset.titleVi}`}
                style={size ? { aspectRatio: `${size.width} / ${size.height}` } : undefined}
              >
                <CampaignImage asset={asset} sizes="(max-width: 700px) 80vw, 560px" />
              </button>
              <p>{asset.titleVi}</p>
            </li>
          );
        })}
      </ul>
      <div className="ui-wrap">
        <a className="ui-row wall-survey" data-tone="trace" href={SURVEY_URL} target="_blank" rel="noopener noreferrer">
          <span className="ui-row-text">
            <strong>Khảo sát tìm hiểu về Não bỏng ngô</strong>
            <small>Dành cho học sinh, khoảng 3 phút. Mở trên Google Forms.</small>
          </span>
          <span className="ui-btn" data-kind="line" data-size="sm">
            Tham gia khảo sát
            <ArrowUpRight size={17} aria-hidden="true" />
          </span>
        </a>
      </div>
      {shown !== null && <CampaignLightbox items={items} index={shown} onClose={close} onIndex={setShown} />}
    </div>
  );
}
