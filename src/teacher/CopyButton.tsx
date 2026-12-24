import { useEffect, useState } from "react";
import { Check, Copy } from "lucide-react";

/** Puts a text on the clipboard and says so on the button itself. */
export default function CopyButton({ text, label, size }: { text: string; label: string; size?: "sm" }) {
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (!copied) return;
    const timer = window.setTimeout(() => setCopied(false), 2400);
    return () => window.clearTimeout(timer);
  }, [copied]);
  return (
    <button
      type="button"
      className="ui-btn"
      data-kind="line"
      data-size={size}
      onClick={() => void navigator.clipboard?.writeText(text).then(() => setCopied(true), () => {})}
    >
      {copied ? <Check size={17} aria-hidden="true" /> : <Copy size={17} aria-hidden="true" />}
      {copied ? "Đã chép" : label}
    </button>
  );
}
