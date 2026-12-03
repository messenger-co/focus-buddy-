import { useEffect, useLayoutEffect, useRef, useState, type MouseEvent } from "react";
import { Link } from "react-router-dom";
import { tr } from "../foundation/language";
import { prefersLessMotion } from "../foundation/useHashTarget";

/** The page's chapters, in order: section id and its short label. */
export const CHAPTERS = [
  { id: "van-de", vi: "Vấn đề", en: "The problem" },
  { id: "thiet-ke", vi: "Thiết kế nghiên cứu", en: "Study design" },
  { id: "giai-phap", vi: "Bốn giải pháp", en: "Four solutions" },
  { id: "ket-qua", vi: "Kết quả", en: "Results" },
  { id: "giai-doan", vi: "Năm giai đoạn", en: "Five stages" },
  { id: "pj-demo", vi: "Bản mô phỏng", en: "Simulation" },
  { id: "thuat-toan", vi: "Thuật toán", en: "Algorithm" },
  { id: "du-lieu", vi: "Dữ liệu đi đâu", en: "Where data goes" },
  { id: "rieng-tu", vi: "Quyền riêng tư", en: "Privacy" },
  { id: "phien-ban", vi: "Phiên bản", en: "Versions" },
] as const;
const IDS = CHAPTERS.map((c) => c.id);

/**
 * The chapter being read: the first section that crosses a thin band at about
 * 40 % of the viewport height. Between sections the last one stays current,
 * and at the very bottom of the page the last chapter is current (it may be
 * too short to ever reach the band).
 */
function useCurrentChapter() {
  const [current, setCurrent] = useState<string | null>(null);
  useEffect(() => {
    if (typeof window.IntersectionObserver !== "function") return;
    const inside = new Set<string>();
    let atEnd = false;
    const pick = () => {
      const first = atEnd ? IDS[IDS.length - 1] : IDS.find((id) => inside.has(id));
      if (first) setCurrent(first);
    };
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          const { id } = entry.target as HTMLElement;
          if (entry.isIntersecting) inside.add(id);
          else inside.delete(id);
        }
        pick();
      },
      { rootMargin: "-38% 0px -58% 0px" },
    );
    for (const id of IDS) {
      const section = document.getElementById(id);
      if (section) observer.observe(section);
    }
    // The page's last pixels: a 1 px sentinel would need markup, so check the scroll position.
    let frame = 0;
    const onScroll = () => {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        const root = document.documentElement;
        const end = root.scrollTop + window.innerHeight >= root.scrollHeight - 2;
        if (end === atEnd) return;
        atEnd = end;
        pick();
      });
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(frame);
    };
  }, []);
  return current;
}

/**
 * "On this page": a sticky chapter rail beside the text on wide screens and a
 * scrolling row of links above it on smaller ones. Links scroll within the
 * page (the router would otherwise reset the scroll position) and move focus
 * to the chapter, so keyboard and screen-reader users continue from there.
 */
export default function ChapterRail() {
  const current = useCurrentChapter();
  const list = useRef<HTMLOListElement>(null);
  const marker = useRef<HTMLSpanElement>(null);

  // Slide the marker beside the current chapter's link.
  useLayoutEffect(() => {
    const link = current ? list.current?.querySelector<HTMLElement>(`[data-chapter="${current}"]`) : null;
    const bar = marker.current;
    if (!bar) return;
    if (!link) {
      bar.style.opacity = "0";
      return;
    }
    bar.style.opacity = "1";
    bar.style.transform = `translateY(${link.offsetTop}px)`;
    bar.style.height = `${link.offsetHeight}px`;
  }, [current]);

  const go = (event: MouseEvent<HTMLAnchorElement>, id: string) => {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const target = document.getElementById(id);
    if (!target) return;
    event.preventDefault();
    target.scrollIntoView({ behavior: prefersLessMotion() ? "auto" : "smooth", block: "start" });
    target.focus({ preventScroll: true });
  };

  return (
    <nav className="pj-rail" aria-labelledby="pj-rail-title">
      <h2 id="pj-rail-title" className="pj-rail-title">
        {tr("Trong trang này", "On this page")}
      </h2>
      <ol ref={list}>
        {CHAPTERS.map((c) => (
          <li key={c.id}>
            <Link
              to={{ hash: c.id }}
              data-chapter={c.id}
              aria-current={current === c.id ? "location" : undefined}
              onClick={(event) => go(event, c.id)}
            >
              {tr(c.vi, c.en)}
            </Link>
          </li>
        ))}
      </ol>
      <span className="pj-rail-marker" ref={marker} aria-hidden="true" />
    </nav>
  );
}
