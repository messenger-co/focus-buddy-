/** One leg: hip, knee and shoe. The far one is drawn first and pedals half a round behind. */
const Leg = ({ far = false }: { far?: boolean }) => (
  <g className="fh-thigh" data-far={far || undefined}>
    <path d="M50 50v25.5" />
    <g className="fh-shin">
      <path d="M50 75.5v22" />
      <path className="fh-shoe" d="M48.5 100h9" />
    </g>
  </g>
);
const Wheel = ({ x }: { x: number }) => (
  <g className="fh-wheel">
    <circle cx={x} cy="90" r="19" />
    <path d={`M${x - 19} 90h38M${x - 9.5} 73.5l19 33M${x + 9.5} 73.5l-19 33`} />
  </g>
);

/**
 * A student cycling home in the evening: out of the school, past the family's door
 * and on to their own desk. The one thing on the street that links the three houses.
 */
export default function Rider() {
  return (
    <div className="fh-ride" aria-hidden="true">
      <svg className="fh-rider" viewBox="0 0 128 112">
        <defs>
          <linearGradient id="fh-beam" x1="0" x2="1">
            <stop offset="0" stopColor="#ffdf9a" stopOpacity="0.8" />
            <stop offset="1" stopColor="#ffb340" stopOpacity="0" />
          </linearGradient>
        </defs>
        <path d="m104 60 118 20v32Z" fill="url(#fh-beam)" />
        <Wheel x={28} />
        <Wheel x={100} />
        <Leg far />
        <path className="fh-frame" d="M28 90l22-32h38L60 88H28M50 58l10 30M100 90 86 46h8" />
        <path className="fh-frame" d="M43 54h13" />
        <circle cx="104" cy="60" r="4" fill="#ffe9b0" />
        <path className="fh-bag" d="M43 23c8-6 14-3 14 4v17c-8 4-15 1-16-5Z" />
        <path className="fh-shirt" d="M50 52 64 26" />
        <Leg />
        <path className="fh-arm" d="M65 28l12 15 13 3" />
        <circle cx="71" cy="12" r="8.5" fill="#f0b98d" />
        <path d="M62 13c-2-12 16-15 18-3-6-3-10-1-11 3-2 0-3 1-3 4Z" fill="#2b0b06" />
        <path d="M63 24l9-2 1 5-5 4Z" fill="#e2402b" />
      </svg>
    </div>
  );
}
