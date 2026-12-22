import { useEffect, useLayoutEffect, useRef, useState, type MouseEvent } from "react";
import { Link } from "react-router-dom";
import { prefersLessMotion } from "../foundation/useHashTarget";

/** The page's chapters, in order: section id and its short label. */
export const CHAPTERS = [
  { id: "van-de", vi: "Vấn đề" },
  { id: "giai-phap", vi: "Giải pháp" },
  { id: "ket-qua", vi: "Kết quả" },
  { id: "thiet-ke", vi: "Cách nghiên cứu" },
  { id: "o-truong", vi: "Ở trường" },
  { id: "rieng-tu", vi: "Riêng tư, hạn chế" },
  { id: "ky-thuat", vi: "Kỹ thuật" },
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
 * "On this page": one row of chapters that stays under the top bar. Links
 * scroll within the page (the router would otherwise reset the scroll
 * position) and move focus to the chapter, so keyboard and screen-reader users
 * continue from there.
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
    bar.style.transform = `translateX(${link.offsetLeft}px)`;
    bar.style.width = `${link.offsetWidth}px`;
    // On a phone the row scrolls sideways: keep the current chapter in it.
    const row = list.current;
    if (row && row.scrollWidth > row.clientWidth)
      row.scrollTo?.({ left: link.offsetLeft - 24, behavior: prefersLessMotion() ? "auto" : "smooth" });
  }, [current]);

  const go = (event: MouseEvent<HTMLAnchorElement>, id: string) => {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const target = document.getElementById(id);
    if (!target) return;
    event.preventDefault();
    // The technical chapter is a folded panel: open it so the jump lands on its content.
    if (target instanceof HTMLDetailsElement) target.open = true;
    target.scrollIntoView({ behavior: prefersLessMotion() ? "auto" : "smooth", block: "start" });
    target.focus({ preventScroll: true });
  };

  return (
    <nav className="pj-rail" aria-label="Trong trang này" data-still="">
      <ol ref={list}>
        {CHAPTERS.map((c) => (
          <li key={c.id}>
            <Link
              to={{ hash: c.id }}
              data-chapter={c.id}
              aria-current={current === c.id ? "location" : undefined}
              onClick={(event) => go(event, c.id)}
            >
              {c.vi}
            </Link>
          </li>
        ))}
        <li className="pj-rail-marker" aria-hidden="true">
          <span ref={marker} />
        </li>
      </ol>
    </nav>
  );
}
