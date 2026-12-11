import { Link } from "react-router-dom";
import { ShieldCheck } from "lucide-react";

/**
 * Shown in place of a research tool until the student has joined the study.
 * Nothing is recorded before consent; the research page explains what is kept.
 */
export default function JoinPrompt({ what }: { what: string }) {
  return (
    <div className="research-join" role="note">
      <ShieldCheck size={18} aria-hidden="true" />
      <div>
        <p>
          {`Để lưu ${what}, em cần tự nguyện tham gia nghiên cứu trước. Dữ liệu chỉ nằm trên thiết bị này, dưới một mã ẩn danh.`}
        </p>
        <Link className="button secondary" to="/nghien-cuu">
          Tham gia nghiên cứu
        </Link>
      </div>
    </div>
  );
}
