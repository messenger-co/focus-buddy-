/** The evening behind the houses: the sun going down between the limestone hills. One to a page. */
export default function Evening() {
  return (
    <svg className="fh-evening" viewBox="0 0 1200 360" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
      <defs>
        <radialGradient id="fh-sun">
          <stop offset="0" stopColor="#fff0cf" stopOpacity="0.95" />
          <stop offset="0.28" stopColor="#ffd08f" stopOpacity="0.6" />
          <stop offset="1" stopColor="#ff9c5c" stopOpacity="0" />
        </radialGradient>
      </defs>
      <circle cx="598" cy="236" r="250" fill="url(#fh-sun)" />
      <circle className="fh-disc" cx="598" cy="236" r="62" />
      <path className="fh-birds" d="M322 96q9-9 16 0 7-9 16 0M372 74q7-7 13 0 6-7 13 0M846 84q8-8 14 0 7-8 15 0" />
      <path
        className="fh-hill-b"
        d="M-20 320c50-16 66-96 116-104 40-6 60 46 96 60 34-26 50-108 104-112 48-4 62 74 104 96 34-14 44-58 88-62 40-4 52 38 86 48 36-22 52-88 102-92 46-4 62 62 104 82 34-22 50-80 98-82 48-2 60 66 100 88 32-14 48-40 86-38 40 2 60 40 90 52 28-10 40-34 66-30v220H-20Z"
      />
      <path
        className="fh-hill-a"
        d="M-20 346c60-8 84-66 140-72 46-4 64 32 110 38 40-20 66-60 116-60 46 0 66 40 112 50 60-20 90-6 142-2 50-4 72-44 122-48 48-4 70 38 114 46 42-16 64-54 114-52 46 2 66 40 108 48 44-8 70-24 122-14v90H-20Z"
      />
    </svg>
  );
}
