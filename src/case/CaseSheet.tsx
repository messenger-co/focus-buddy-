import { MOVES, PLACES, POND, SIZE, type Episode, type Sheet } from "./episodes";
import "./case.css";

const CELL = 24;
const at = (n: number) => 14 + n * CELL;
const EDGE = at(SIZE) + 26;

/** The school yard of 1986 on squared paper, north above. */
function YardMap() {
  return (
    <svg className="vk-map" viewBox={`0 0 ${EDGE} ${EDGE}`} role="img" aria-label="Bản đồ sân trường trên lưới 10 × 10. Tọa độ từng nơi viết ở dưới.">
      {POND.map(([x, y]) => (
        <rect key={`${x}${y}`} x={at(x) - CELL / 2} y={EDGE - at(y) - CELL / 2} width={CELL} height={CELL} fill="#9cc8f4" />
      ))}
      <path
        d={Array.from({ length: SIZE }, (_, i) => `M${at(i + 1)} ${EDGE - at(1)}V${EDGE - at(SIZE)}M${at(1)} ${EDGE - at(i + 1)}H${at(SIZE)}`).join("")}
        className="vk-grid"
      />
      {Array.from({ length: SIZE }, (_, i) => (
        <g key={i} className="vk-nums">
          <text x={at(i + 1)} y={EDGE - 14}>
            {i + 1}
          </text>
          <text x={14} y={EDGE - at(i + 1) + 4}>
            {i + 1}
          </text>
        </g>
      ))}
      <text x={at(4.5)} y={EDGE - at(7.5) + 4} className="vk-pond">
        ao
      </text>
      {Object.entries(PLACES).map(([name, [x, y]], i) => (
        <g key={name} className="vk-place" data-start={!i || undefined}>
          <circle cx={at(x)} cy={EDGE - at(y)} r={5.5} />
          <text x={at(x)} y={EDGE - at(y) - 9}>
            {name}
          </text>
        </g>
      ))}
      <path d={`M${EDGE - 18} 40V14m-6 8 6-8 6 8`} className="vk-north" />
      <text x={EDGE - 18} y={54} className="vk-nums">
        bắc
      </text>
    </svg>
  );
}

function Body({ sheet }: { sheet: Sheet }) {
  switch (sheet.kind) {
    case "clues":
      return (
        <>
          {sheet.intro && <p>{sheet.intro}</p>}
          <ol className="vk-clues">
            {sheet.clues.map((clue) => (
              <li key={clue}>{clue}</li>
            ))}
          </ol>
        </>
      );
    case "code":
      return (
        <>
          <p className="vk-code" translate="no">
            {sheet.rows.map((row) => (
              <span key={row}>{row}</span>
            ))}
          </p>
          <p>{sheet.note}</p>
        </>
      );
    case "table":
      return (
        <table className="vk-table">
          <thead>
            <tr>
              {sheet.head.map((one) => (
                <th key={one} scope="col">
                  {one}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {sheet.rows.map((row) => (
              <tr key={row[0]}>
                {row.map((cell, i) => (
                  <td key={i}>{cell}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      );
    case "map":
      return (
        <>
          <YardMap />
          <p>{Object.entries(PLACES).map(([name, [x, y]]) => `${name} (${x}; ${y})`).join(", ")}.</p>
          <ol className="vk-clues" data-short="">
            {sheet.way.map((step, i) => (
              <li key={i} data-lost={MOVES[i][0] === null || undefined}>
                {step}
              </li>
            ))}
          </ol>
          <p>{sheet.rule}</p>
        </>
      );
    case "said":
      return (
        <>
          <dl className="vk-said">
            {sheet.lines.map((line) => (
              <div key={line.who}>
                <dt>{line.who}</dt>
                <dd>“{line.says}”</dd>
              </div>
            ))}
          </dl>
          <p>{sheet.note}</p>
        </>
      );
    case "letter":
      return (
        <>
          <ol className="vk-letter">
            {sheet.lines.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ol>
          <p className="vk-pairs">
            {sheet.pairs.map((pair, i) => (
              <span key={i}>{pair.join(" – ")}</span>
            ))}
          </p>
          <p>{sheet.note}</p>
        </>
      );
  }
}

/** What there is to go by, to be copied onto paper. */
export default function CaseSheet({ episode, small }: { episode: Episode; small?: boolean }) {
  return (
    <div className="vk-sheet" data-ground="paper" data-small={small || undefined}>
      <Body sheet={episode.sheet} />
    </div>
  );
}
