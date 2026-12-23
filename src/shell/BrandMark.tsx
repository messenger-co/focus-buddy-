import { Fox } from "../ui/scene/parts";

/** Buddy the fox, reduced to a mark: readable at 28 px on white and on night. */
export default function BrandMark({ size = 36 }: { size?: number }) {
  return (
    <svg className="sh-mark" width={size} height={size} viewBox="0 0 40 40" aria-hidden="true">
      <rect width="40" height="40" rx="12" fill="#0d1b3e" />
      <Fox />
    </svg>
  );
}
