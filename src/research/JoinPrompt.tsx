import { Link, useLocation } from "react-router-dom";
import { ArrowRight } from "lucide-react";

/**
 * Shown in place of a research tool until the student has joined the study.
 * Nothing is recorded before consent; the research page explains what is kept.
 */
export default function JoinPrompt({ what }: { what: string }) {
  const { pathname, hash } = useLocation();
  return (
    <div className="ui-join" role="note">
      <p>
        {`Để lưu ${what}, em cần tự nguyện tham gia nghiên cứu trước. Dữ liệu chỉ nằm trên thiết bị này, dưới một mã ẩn danh.`}
      </p>
      <Link className="ui-btn" to="/nghien-cuu#tham-gia" state={{ back: pathname + hash }}>
        Tham gia nghiên cứu
        <ArrowRight size={19} className="ui-go" aria-hidden="true" />
      </Link>
    </div>
  );
}
