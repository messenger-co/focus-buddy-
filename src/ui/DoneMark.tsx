/** A tick that draws itself: something was saved. */
export function DoneMark() {
  return (
    <svg className="ui-done" viewBox="0 0 64 64" aria-hidden="true">
      <circle cx="32" cy="32" r="28.5" pathLength={1} />
      <path d="M20.5 33 28.5 41.5 44 24.5" pathLength={1} />
    </svg>
  );
}
