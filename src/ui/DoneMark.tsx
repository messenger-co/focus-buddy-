/** A tick that draws itself: something was saved. */
export function DoneMark() {
  return (
    <svg className="ui-done" viewBox="0 0 64 64" aria-hidden="true">
      <circle cx="32" cy="32" r="28.500" pathLength={1} />
      <path d="M20.500 33 28.500 41.500 44 24.500" pathLength={1} />
    </svg>
  );
}
