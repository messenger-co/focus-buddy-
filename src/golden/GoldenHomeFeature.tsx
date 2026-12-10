import { useEffect, useRef, useState, type CSSProperties } from "react";
import { Link } from "react-router-dom";
import { Bot, Image as ImageIcon } from "lucide-react";
import { campaignImgProps, getCampaignAsset } from "../foundation/campaignMedia";
import { CampaignLightbox } from "../foundation/CampaignShowcase";
import { tr } from "../foundation/language";
import { useLampReady, usePointerLight } from "../foundation/motion";
import { GOLDEN_TASK_PATH } from "./prefix";
import "./golden-home.css";

/** Session flag: the hero's full opening sequence plays once per visit. */
const INTRO_SEEN = "fb-home-intro-seen";

function introSeen(): boolean {
  try {
    return window.sessionStorage.getItem(INTRO_SEEN) === "1";
  } catch {
    return false;
  }
}

const STEPS = [
  ["Tự đánh giá", "Self-check"],
  ["Nhận nhiệm vụ (1–2 phút)", "Get a task (1–2 min)"],
  ["20 phút trên giấy, thiết bị ngoài tầm mắt", "20 minutes on paper, devices out of sight"],
  ["Tự đánh giá lại", "Reflect"],
  ["Nhận phản hồi", "Get feedback"],
] as const;

/**
 * Homepage hero for the project's core intervention, "20 PHÚT TẬP TRUNG VÀNG".
 * The project's key visual (scattered "popcorn" distractions gathering into a
 * golden line of focus, then students working on paper with their phones put
 * away) fills the band uncropped on wide screens, and the title and actions
 * sit in the dark space the image leaves on its left. Narrower screens stack the visual above the copy. The rail lists
 * the five steps; the original vertical campaign poster stays available in
 * full through the lightbox.
 */
export default function GoldenHomeFeature({ running }: { running: boolean }) {
  const [posterOpen, setPosterOpen] = useState(false);
  const originalPoster = getCampaignAsset("poster-20min-golden");
  const stage = useRef<HTMLDivElement>(null);
  // Read once on mount; the flag is written after paint so a re-render never cuts the sequence short.
  const [intro] = useState(() => !introSeen());
  useEffect(() => {
    try {
      window.sessionStorage.setItem(INTRO_SEEN, "1");
    } catch {
      // Private mode without storage: the sequence simply plays on each open.
    }
  }, []);
  useLampReady(stage, ".gh-hero-img");
  usePointerLight(stage, { x: 14, y: 8 });

  return (
    <>
      {/* The hero runs its own opening sequence, so the site-wide scroll reveal leaves it alone. */}
      <section className={`gh-hero${intro ? " gh-intro" : ""}`} aria-labelledby="gh-title" data-no-reveal="">
        <div className="gh-hero-stage" ref={stage}>
          <img
            data-tilt=""
            className="gh-hero-img"
            {...campaignImgProps("popcorn-brain-keyvisual.webp", "(max-width: 1260px) 100vw, 1204px")}
            alt={tr(
              "Những hạt “bỏng ngô” xao nhãng tụ lại thành một dải sáng tập trung, dẫn tới ba học sinh đang làm bài trên giấy, điện thoại úp vào khay",
              "Scattered “popcorn” distractions gather into a golden line of focus that leads to three students working on paper, their phones face-down in a tray",
            )}
            fetchPriority="high"
            decoding="async"
          />
          <div className="gh-hero-scrim" aria-hidden="true" />
          <span className="gh-hero-light" data-light="" aria-hidden="true" />
          <div className="gh-hero-body">
            <h2 id="gh-title">{tr("20 phút tập trung vàng", "Golden 20-minute focus")}</h2>
            <p className="gh-sub">
              {tr("Hai mươi phút ngoại tuyến, một nhiệm vụ trên giấy", "Twenty minutes offline, one task on paper")}
            </p>
            {/* Buddy rises above the main actions rather than sitting on them (phones). */}
            <div className="gh-actions" data-buddy-avoid="">
              <Link
                className="button primary gh-start"
                // The countdown timer; a running paper-task session goes back to its own step.
                to={running ? GOLDEN_TASK_PATH : "/tap-trung-vang"}
              >
                {running
                  ? tr("Quay lại phiên 20 phút", "Back to your 20 minutes")
                  : tr("Bắt đầu 20 phút tập trung vàng", "Start the Golden 20")}
              </Link>
              <Link className="button secondary gh-about" to="/gioi-thieu-du-an">
                {tr("Tìm hiểu dự án nghiên cứu", "About the research project")}
              </Link>
            </div>
          </div>
        </div>
        <div className="gh-hero-rail">
          <ol className="gh-steps" aria-label={tr("Năm bước của phiên", "The five steps of a session")}>
            {STEPS.map(([vi, en], i) => (
              <li key={vi} style={{ "--i": i } as CSSProperties}>
                <span aria-hidden="true">{String(i + 1).padStart(2, "0")}</span>
                {tr(vi, en)}
              </li>
            ))}
          </ol>
          <div className="gh-hero-foot">
            <p className="gh-bot">
              <Bot size={15} aria-hidden="true" />
              {tr(
                "Bật Không làm phiền trước khi bắt đầu. Cứu trợ tập trung gợi ý nhiệm vụ theo quy tắc minh bạch và AI tùy chọn.",
                "Turn on Do Not Disturb before you start. Focus Rescue suggests tasks with transparent rules and optional AI.",
              )}
            </p>
            <button type="button" className="gh-poster-chip" onClick={() => setPosterOpen(true)}>
              <ImageIcon size={13} aria-hidden="true" />
              {tr("Xem áp phích gốc", "Original poster")}
            </button>
          </div>
        </div>
      </section>

      {posterOpen && (
        <CampaignLightbox
          items={[originalPoster]}
          index={0}
          onClose={() => setPosterOpen(false)}
          onIndex={() => {}}
        />
      )}
    </>
  );
}
