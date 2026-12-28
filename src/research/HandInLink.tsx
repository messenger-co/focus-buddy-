import { Link } from "react-router-dom";
import { QrCode } from "lucide-react";
import { SUMMARY_QR_ID } from "./paths";

/** To the code a teacher scans. It stands at the head of the student's own pages, also before joining: that page says what is still needed. */
export default function HandInLink({ kind, size }: { kind?: "gold"; size?: "lg" }) {
  return (
    <Link className="ui-btn" data-kind={kind} data-size={size} to={`/nghien-cuu#${SUMMARY_QR_ID}`}>
      <QrCode size={20} aria-hidden="true" />
      Mã QR cho thầy cô quét
    </Link>
  );
}
