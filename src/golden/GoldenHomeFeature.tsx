import { Link } from "react-router-dom";
import { ArrowRight, Bot, Sparkles } from "lucide-react";
import { campaignUrl } from "../foundation/campaignMedia";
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
 * Homepage feature for the project's core intervention. Kept small and free
 * of the golden-flow code so the dashboard bundle stays light.
 */
export default function GoldenHomeFeature({ running }: { running: boolean }) {
  return (
    <section className="gh-feature" aria-labelledby="gh-title">
      <div className="gh-poster">
        <img
          src={campaignUrl("poster-20min-golden.jpg")}
          alt={tr(
            "Áp phích 20 phút tập trung vàng của Trường THCS Đồng Giao",
            "Dong Giao Secondary School's Golden 20-minute focus poster",
          )}
          decoding="async"
        />
      </div>
      <div className="gh-copy">
        <span className="gh-kicker">
          <Sparkles size={14} aria-hidden="true" />
          {tr("CAN THIỆP CHÍNH · DỰ ÁN POPCORN BRAIN", "CORE INTERVENTION · POPCORN BRAIN PROJECT")}
        </span>
        <h2 id="gh-title">{tr("20 PHÚT TẬP TRUNG VÀNG", "GOLDEN 20-MINUTE FOCUS")}</h2>
        <p>
          {tr(
            "Một nhiệm vụ vừa sức, Không làm phiền, thiết bị cất khỏi tầm mắt và 20 phút làm việc trên giấy. Sau đó em tự đánh giá và nhận phản hồi.",
            "One task that fits you, Do Not Disturb, devices out of sight and 20 minutes of work on paper. Then you reflect and get feedback.",
          )}
        </p>
        <p className="gh-bot">
          <Bot size={15} aria-hidden="true" />
          {tr(
            "Cứu trợ tập trung gợi ý nhiệm vụ và giải thích vì sao.",
            "Focus Rescue suggests a task and explains why.",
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
  );
}
