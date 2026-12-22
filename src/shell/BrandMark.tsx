/** Buddy the fox, reduced to a mark: readable at 28 px on white and on night. */
export default function BrandMark({ size = 36 }: { size?: number }) {
  return (
    <svg className="sh-mark" width={size} height={size} viewBox="0 0 40 40" aria-hidden="true">
      <rect width="40" height="40" rx="12" fill="#0d1b3e" />
      <path d="M7.4 7.6 15.6 12.4a12.6 12.6 0 0 1 8.8 0l8.2-4.8c.7-.4 1.5.2 1.4 1l-1 11.6c-.6 7-6.9 12-13 12s-12.4-5-13-12L6 8.6c-.1-.8.7-1.4 1.4-1Z" fill="#f5872f" />
      <path d="M7.3 21.2c4.6-.9 9.6 2.2 12.7 9.2 3.1-7 8.100-10.100 12.700-9.200-1 6.600-6.900 11-12.700 11s-11.700-4.400-12.700-11Z" fill="#fff6e9" />
      <circle cx="14.300" cy="20.400" r="1.700" fill="#0d1b3e" />
      <circle cx="25.700" cy="20.400" r="1.700" fill="#0d1b3e" />
      <ellipse cx="20" cy="29.400" rx="2.100" ry="1.500" fill="#0d1b3e" />
    </svg>
  );
}
