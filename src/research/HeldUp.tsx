import { useMemo } from "react";
import { qrPath } from "./QrCode";
import "./held-up.css";

/** A real code in the pictures, so it looks like the ones teachers know: it holds the address of this page's app. */
export const useAppCode = () => useMemo(() => qrPath(window.location.origin + window.location.pathname), []);

/**
 * What the camera would see: in the classroom, a student holds up a phone with
 * the code on it. Shown in the frame until the camera is on.
 */
export default function HeldUp() {
  const { size, d } = useAppCode();
  return (
    <svg className="hup" viewBox="0 0 320 320" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <linearGradient id="hu-wall" x1="1" y1="0" x2="0" y2="0.7">
          <stop offset="0" stopColor="#fff3d3" />
          <stop offset="1" stopColor="#d9ac72" />
        </linearGradient>
        <linearGradient id="hu-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#bcd9ff" />
          <stop offset="1" stopColor="#fff2cf" />
        </linearGradient>
        <linearGradient id="hu-board" x1="1" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#2f8f70" />
          <stop offset="1" stopColor="#0d4a39" />
        </linearGradient>
        <linearGradient id="hu-desk" x1="1" y1="0" x2="0" y2="0">
          <stop offset="0" stopColor="#e9b06c" />
          <stop offset="1" stopColor="#9a5b2a" />
        </linearGradient>
        <linearGradient id="hu-edge" x1="0" y1="1" x2="1" y2="0">
          <stop offset="0" stopColor="#060d26" />
          <stop offset="0.6" stopColor="#1c2f68" />
          <stop offset="1" stopColor="#8fabff" />
        </linearGradient>
        <linearGradient id="hu-screen" x1="0" y1="1" x2="1" y2="0">
          <stop offset="0" stopColor="#12246b" />
          <stop offset="1" stopColor="#3a68ea" />
        </linearGradient>
        <linearGradient id="hu-skin" x1="0" y1="1" x2="1" y2="0">
          <stop offset="0" stopColor="#d98f5d" />
          <stop offset="0.5" stopColor="#f3bb8b" />
          <stop offset="1" stopColor="#ffdfbd" />
        </linearGradient>
        <linearGradient id="hu-cuff" x1="0" y1="1" x2="1" y2="0">
          <stop offset="0" stopColor="#c3cfe8" />
          <stop offset="1" stopColor="#ffffff" />
        </linearGradient>
        <radialGradient id="hu-sunlight" cx="0.9" cy="0.16" r="0.95">
          <stop offset="0" stopColor="#fff6d8" stopOpacity="0.85" />
          <stop offset="1" stopColor="#fff6d8" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="hu-corner" r="0.74">
          <stop offset="0.55" stopColor="#1a0f05" stopOpacity="0" />
          <stop offset="1" stopColor="#1a0f05" stopOpacity="0.5" />
        </radialGradient>
      </defs>

      <g className="hup-far">
        <path d="M-20-20h360v360H-20Z" fill="url(#hu-wall)" />
        <path d="M-26 28h176v112H-26Z" fill="#a4683a" />
        <path d="M-20 35h163v98H-20Z" fill="url(#hu-board)" />
        <path d="M14 58h70M14 74h96M14 90h54" stroke="#e6fff5" strokeOpacity="0.6" strokeWidth="4" strokeLinecap="round" />
        <path d="M212 6h128v138H212Z" fill="#fff8e6" />
        <path d="M220 13h120v124H220Z" fill="url(#hu-sky)" />
        <path d="M220 110c14-24 26-26 40-6 12-30 30-32 44-4 10-14 22-16 36-4v41H220Z" fill="#7d9ce6" />
        <path d="M220 126c22-16 50-16 74-4 18-8 32-8 46-2v17H220Z" fill="#4c78d4" />
        <path d="M274 12v126M220 72h120" stroke="#fff8e6" strokeWidth="6" />
        {[
          [34, 170],
          [96, 160],
          [250, 162],
          [304, 172],
        ].map(([x, y]) => (
          <g key={x} transform={`translate(${x} ${y})`}>
            <path d="M-23 54c0-30 8-40 23-40s23 10 23 40Z" fill="#f7faff" />
            <path d="M23 54c0-30-8-40-23-40 8 4 10 20 10 40Z" fill="#ffffff" />
            <circle r="16" fill="#2a1a16" />
            <path d="M4-15a16 16 0 0 1 11 18c-1-9-5-14-11-18Z" fill="#6d4a35" />
          </g>
        ))}
        <path d="M-20 208h360v22H-20Z" fill="url(#hu-desk)" />
        <path d="M-20 230h360v110H-20Z" fill="#7a4520" />
        <path d="M-20 262h360v26H-20Z" fill="url(#hu-desk)" />
        <path d="M-20 288h360v60H-20Z" fill="#5f3213" />
        <path d="M-20-20h360v360H-20Z" fill="url(#hu-sunlight)" />
      </g>
      <path d="M0 0h320v320H0Z" fill="url(#hu-corner)" />

      <g className="hup-hand">
        <path d="M242 350c30-24 38-52 34-84-3-24-12-44-24-58l-60 26-64 74 12 42Z" fill="url(#hu-skin)" />
        <path d="M160 338c46 4 90-10 132-46l50 40v44H150Z" fill="url(#hu-cuff)" />
        <path d="M160 338c46 4 90-10 132-46l-7-10c-38 33-80 47-124 43Z" fill="#ffffff" />
        <path d="M206 336l14 30M250 320l22 34" stroke="#9fb0d2" strokeOpacity="0.6" strokeWidth="2.4" strokeLinecap="round" />

        <path d="M118 30h84c14 0 24 10 24 24v204c0 14-10 24-24 24h-84c-14 0-24-10-24-24V54c0-14 10-24 24-24Z" fill="url(#hu-edge)" />
        <path d="M119 37h82c11 0 18 7 18 18v202c0 11-7 18-18 18h-82c-11 0-18-7-18-18V55c0-11 7-18 18-18Z" fill="url(#hu-screen)" />
        <path d="M118 62h58M118 74h36" stroke="#fff" strokeWidth="5.5" strokeLinecap="round" />
        <rect x="111" y="88" width="98" height="98" rx="11" fill="#fff" />
        <g className="hup-code">
          <svg x="111" y="88" width="98" height="98" viewBox={`1 1 ${size - 2} ${size - 2}`} shapeRendering="crispEdges">
            <path d={d} fill="#0d1b3f" />
          </svg>
        </g>
        <rect x="111" y="198" width="98" height="62" rx="11" fill="#fff" fillOpacity="0.96" />
        <path d="M121 213l3 3 5.5-6M121 229l3 3 5.5-6M121 245l3 3 5.5-6" fill="none" stroke="#2554d8" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M138 213h58M138 229h46M138 245h52" stroke="#aebbd8" strokeWidth="5" strokeLinecap="round" />
        <path d="M204 40c9 2 14 8 14 17v96L118 37h83Z" fill="#fff" fillOpacity="0.1" />
        <g className="hup-tick">
          <circle cx="160" cy="137" r="30" fill="#fff" fillOpacity="0.94" />
          <circle cx="160" cy="137" r="24" fill="#0f8a67" />
          <path d="M149 137.5l8 8 14.5-16.5" fill="none" stroke="#fff" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
        </g>

        {[196, 219, 241, 262].map((y, i) => (
          <g key={y} transform={`translate(${84 + i * 1.5} ${y}) rotate(${-7 + i * 3})`}>
            <rect width={28 - i} height="20" rx="10" fill="url(#hu-skin)" />
            <path d={`M4 17.5h${19 - i}`} stroke="#b9713f" strokeOpacity="0.55" strokeWidth="2.6" strokeLinecap="round" />
          </g>
        ))}
        <path d="M276 292c4-32-2-62-20-82-11-13-26-25-39-24-12 1-13 14-4 22 14 12 20 28 20 50 0 26 5 44 16 58Z" fill="url(#hu-skin)" />
        <path d="M213 208c14 12 20 28 20 50 0 26 5 44 16 58" fill="none" stroke="#b9713f" strokeOpacity="0.6" strokeWidth="2.6" strokeLinecap="round" />
        <path d="M212 191c6-3 14 0 18 6 2 4-2 6-6 4-5-2-11-6-12-10Z" fill="#fff0e0" fillOpacity="0.85" />
      </g>
    </svg>
  );
}
