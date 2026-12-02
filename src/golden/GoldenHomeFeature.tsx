import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Bot, Image as ImageIcon, Sparkles } from "lucide-react";
import { campaignUrl, getCampaignAsset } from "../foundation/campaignMedia";
import { CampaignLightbox } from "../foundation/CampaignShowcase";
import { tr } from "../foundation/language";
import "./golden-home.css";

const STEPS = [
  ["Tự đánh giá", "Self-check"],
  ["Nhận nhiệm vụ · 1–2 phút", "Get a task · 1–2 min"],
  ["20 phút trên giấy", "20 minutes on paper"],
  ["Tự đánh giá lại", "Reflect"],
  ["Nhận phản hồi", "Get feedback"],
] as const;

/**
 * Homepage editorial feature for the project's core intervention.
 * Uses a landscape campus reading photo for clean widescreen framing while
 * preserving the original vertical campaign poster in full via lightbox.
 */
export default function GoldenHomeFeature({ running }: { running: boolean }) {
  const [posterOpen, setPosterOpen] = useState(false);
  const originalPoster = getCampaignAsset("poster-20min-golden");

  return (
    <>
      <section className="gh-feature" aria-labelledby="gh-title">
        <div className="gh-media">
          <img
            src={campaignUrl("students-library-reading.jpg")}
            alt={tr(
              "Học sinh Trường THCS Đồng Giao đọc sách tập trung trong thư viện",
              "Dong Giao Secondary School students reading intently in the school library",
            )}
            decoding="async"
          />
          <div className="gh-media-scrim" aria-hidden="true" />
          <div className="gh-media-caption">
            <span>{tr("THCS Đồng Giao · 20 phút ngoại tuyến", "Dong Giao Secondary · 20 min offline")}</span>
            <button
              type="button"
              className="gh-poster-chip"
              onClick={() => setPosterOpen(true)}
            >
              <ImageIcon size={13} aria-hidden="true" />
              {tr("Xem áp phích gốc", "Original poster")}
            </button>
          </div>
        </div>

        <div className="gh-copy">
          <span className="gh-kicker">
            <Sparkles size={14} aria-hidden="true" />
            {tr("CAN THIỆP CHÍNH · DỰ ÁN POPCORN BRAIN", "CORE INTERVENTION · POPCORN BRAIN PROJECT")}
          </span>
          <h2 id="gh-title">{tr("20 PHÚT TẬP TRUNG VÀNG", "GOLDEN 20-MINUTE FOCUS")}</h2>
          <p>
            {tr(
              "Một nhiệm vụ vừa sức trên giấy, bật Không làm phiền, để thiết bị ngoài tầm mắt 20 phút rồi tự đánh giá trung thực và nhận phản hồi.",
              "One right-sized task on paper, Do Not Disturb on, devices out of sight for 20 minutes, followed by honest self-reflection and feedback.",
            )}
          </p>
          <p className="gh-bot">
            <Bot size={15} aria-hidden="true" />
            {tr(
              "Cứu trợ tập trung gợi ý nhiệm vụ theo quy tắc minh bạch và AI tùy chọn.",
              "Focus Rescue suggests tasks with transparent rules and optional AI.",
            )}
          </p>
          <ol className="gh-steps">
            {STEPS.map(([vi, en], i) => (
              <li key={vi}>
                <span aria-hidden="true">{i + 1}</span>
                {tr(vi, en)}
              </li>
            ))}
          </ol>
          <div className="gh-actions">
            <Link className="button primary gh-start" to="/tap-trung-vang">
              {running
                ? tr("Quay lại phiên 20 phút", "Back to your 20 minutes")
                : tr("Bắt đầu 20 phút tập trung vàng", "Start the Golden 20")}
              <ArrowRight size={16} aria-hidden="true" />
            </Link>
            <Link className="inline-link" to="/gioi-thieu-du-an">
              {tr("Tìm hiểu dự án nghiên cứu", "About the research project")}
            </Link>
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
