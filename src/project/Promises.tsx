import { useSay } from "../foundation/reader";
/** The record stays on the student's own phone. */
function OnDevice() {
  return (
    <>
      <rect x="86" y="14" width="72" height="132" rx="14" fill="#14264d" />
      <rect x="92" y="21" width="60" height="118" rx="8" fill="#eef3ff" />
      <path d="M102 98h40M102 110h30M102 122h36" stroke="#b9c6e4" strokeWidth="5" strokeLinecap="round" />
      <g className="prm-act">
        <path d="M110 58v-9a12 12 0 0 1 24 0v9" fill="none" stroke="#14264d" strokeWidth="6" strokeLinecap="round" />
        <rect x="103" y="56" width="38" height="30" rx="8" fill="#ffbf3c" />
        <path d="M122 67v8" stroke="#14264d" strokeWidth="5" strokeLinecap="round" />
      </g>
    </>
  );
}

/** A tag with a code on it where a name would be. */
function NoName() {
  return (
    <>
      <path d="M122 10v26" stroke="#2554d8" strokeWidth="10" />
      <g className="prm-act">
        <rect x="58" y="34" width="128" height="106" rx="16" fill="#fff" />
        <path d="M58 50a16 16 0 0 1 16-16h96a16 16 0 0 1 16 16v14H58Z" fill="#2554d8" />
        <rect x="108" y="42" width="28" height="8" rx="4" fill="#fff" />
        <circle cx="122" cy="88" r="13" fill="#c9d7fb" />
        <rect x="70" y="106" width="104" height="24" rx="9" fill="#ffe2a1" />
        <text x="122" y="124.5" textAnchor="middle">
          FB-7K3M9Q
        </text>
      </g>
    </>
  );
}

/** An eraser going over the lines. */
function Erase() {
  return (
    <>
      <rect x="62" y="16" width="112" height="130" rx="10" fill="#fff" />
      <path d="M78 42h80M78 62h80M78 122h64" stroke="#b9c6e4" strokeWidth="5" strokeLinecap="round" />
      <path d="M78 82h26M78 102h16" stroke="#b9c6e4" strokeWidth="5" strokeLinecap="round" />
      <path d="M112 82h40M104 102h30" stroke="#e8edf8" strokeWidth="5" strokeLinecap="round" />
      <g className="prm-act prm-rub">
        <g transform="rotate(-32 140 94)">
          <rect x="112" y="78" width="64" height="32" rx="8" fill="#e58b75" />
          <path d="M136 78h32a8 8 0 0 1 8 8v16a8 8 0 0 1-8 8h-32Z" fill="#2554d8" />
        </g>
      </g>
      <path d="M96 114h.1M108 118h.1M100 90h.1" stroke="#e58b75" strokeWidth="5" strokeLinecap="round" />
    </>
  );
}

const PROMISES = [
  { title: "Nằm trên máy của em", text: "Ghi chép nghiên cứu không gửi lên máy chủ nào.", art: OnDevice },
  { title: "Không ghi tên thật", text: "Chỉ có một mã ngẫu nhiên, như mã trên thẻ này.", art: NoName },
  { title: "Xoá lúc nào cũng được", text: "Em dừng tham gia và xoá hết ghi chép của mình.", art: Erase },
] as const;

/** What the student can count on, before the folds that spell it out. */
export default function Promises() {
  const say = useSay();
  return (
    <ul className="prm reveal-stagger" data-reveal="">
      {PROMISES.map(({ title, text, art: Art }) => (
        <li key={title}>
          <svg viewBox="0 0 244 160" aria-hidden="true">
            <g className="prm-in">
              <Art />
            </g>
          </svg>
          <h3 className="ui-h4">{say(title)}</h3>
          <p>{say(text)}</p>
        </li>
      ))}
    </ul>
  );
}
