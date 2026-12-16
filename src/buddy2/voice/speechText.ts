/**
 * Turns a Buddy line into plain spoken Vietnamese for the AI voice.
 *
 * The screen always keeps the original text; only this spoken copy is sent to
 * Azure AI Speech. It removes what should not be read aloud (markdown, code, links,
 * emoji, bracket tags, markup) and writes numbers, dates, times, units, maths
 * symbols and common abbreviations as words. Long or technical text becomes a
 * short spoken summary that points to the screen.
 */

export interface SpokenText {
  text: string;
  /** True when the spoken copy is shorter than the line (the rest stays on screen). */
  summarized: boolean;
}

/** Longest spoken copy; the buddy-voice function accepts up to 320 characters. */
export const SPOKEN_MAX_CHARS = 280;

const SCREEN_TAIL = "Phần còn lại bạn xem trên màn hình nhé.";
const ONLY_SCREEN = "Bạn xem chi tiết trên màn hình nhé.";

const DIGITS = ["không", "một", "hai", "ba", "bốn", "năm", "sáu", "bảy", "tám", "chín"];

/** 0-999 in words; `inside` = a larger group came before (so 5 reads "không trăm lẻ năm"). */
function readTriple(n: number, inside: boolean): string {
  const h = Math.floor(n / 100);
  const t = Math.floor((n % 100) / 10);
  const u = n % 10;
  const words: string[] = [];
  if (h > 0 || inside) words.push(DIGITS[h], "trăm");
  if (t === 0) {
    if (u > 0) {
      if (h > 0 || inside) words.push("lẻ");
      words.push(DIGITS[u]);
    }
  } else if (t === 1) {
    words.push("mười");
    if (u === 5) words.push("lăm");
    else if (u > 0) words.push(DIGITS[u]);
  } else {
    words.push(DIGITS[t], "mươi");
    if (u === 1) words.push("mốt");
    else if (u === 4) words.push("tư");
    else if (u === 5) words.push("lăm");
    else if (u > 0) words.push(DIGITS[u]);
  }
  return words.join(" ");
}

const GROUPS = ["", "nghìn", "triệu", "tỷ"];

/** Whole numbers in Vietnamese words, e.g. 2026 = "hai nghìn không trăm hai mươi sáu". */
export function numberToWords(value: number): string {
  if (!Number.isFinite(value)) return "";
  if (value < 0) return `âm ${numberToWords(-value)}`;
  const n = Math.floor(value);
  if (n === 0) return "không";
  if (n >= 1e12) return digitsToWords(String(n));
  const groups: number[] = [];
  for (let rest = n; rest > 0; rest = Math.floor(rest / 1000)) groups.push(rest % 1000);
  const words: string[] = [];
  for (let i = groups.length - 1; i >= 0; i--) {
    const group = groups[i];
    if (group === 0) continue;
    words.push(readTriple(group, words.length > 0));
    if (GROUPS[i]) words.push(GROUPS[i]);
  }
  return words.join(" ");
}

/** Reads each digit: phone numbers, codes, long runs. */
export function digitsToWords(digits: string): string {
  return [...digits].filter((d) => /\d/.test(d)).map((d) => DIGITS[Number(d)]).join(" ");
}

/** A number as written ("1.500", "3,5", "1,000", "0,05") in words. */
function readNumber(raw: string): string {
  const negative = raw.startsWith("-") || raw.startsWith("−");
  const body = negative ? raw.slice(1) : raw;
  const prefix = negative ? "âm " : "";
  if (/^\d{1,3}(?:\.\d{3})+$/.test(body) || /^\d{1,3}(?:,\d{3})+$/.test(body)) {
    return prefix + numberToWords(Number(body.replace(/[.,]/g, "")));
  }
  const decimal = body.match(/^(\d+)[.,](\d+)$/);
  if (decimal) {
    const [, whole, fraction] = decimal;
    const after = fraction.startsWith("0") || fraction.length > 3 ? digitsToWords(fraction) : numberToWords(Number(fraction));
    return `${prefix}${numberToWords(Number(whole))} phẩy ${after}`;
  }
  if (/^\d+$/.test(body)) {
    // Long runs and numbers with a leading zero (phone numbers, codes) are read digit by digit.
    if (body.length > 12 || (body.length > 1 && body.startsWith("0"))) return prefix + digitsToWords(body);
    return prefix + numberToWords(Number(body));
  }
  return raw;
}

const UNITS: Array<[RegExp, string]> = [
  [/^km\/h$/i, "ki lô mét trên giờ"],
  [/^m\/s$/i, "mét trên giây"],
  [/^km²$/i, "ki lô mét vuông"],
  [/^m²$/i, "mét vuông"],
  [/^cm²$/i, "xăng ti mét vuông"],
  [/^m³$/i, "mét khối"],
  [/^cm³$/i, "xăng ti mét khối"],
  [/^km$/i, "ki lô mét"],
  [/^cm$/i, "xăng ti mét"],
  [/^mm$/i, "mi li mét"],
  [/^m$/, "mét"],
  [/^kg$/i, "ki lô gam"],
  [/^g$/, "gam"],
  [/^mg$/i, "mi li gam"],
  [/^ml$/i, "mi li lít"],
  [/^l$/i, "lít"],
  [/^°C$/i, "độ C"],
  [/^°$/, "độ"],
  [/^s$/, "giây"],
  [/^(?:min|p|ph)$/i, "phút"],
  [/^h$/i, "giờ"],
  [/^k$/, "nghìn"],
  [/^%$/, "phần trăm"],
];

function unitWords(unit: string): string | null {
  for (const [pattern, words] of UNITS) if (pattern.test(unit)) return words;
  return null;
}

/** Whole-word abbreviations; case matters for most of them. */
const ABBREVIATIONS: Array<[RegExp, string]> = [
  [/(?<![\p{L}\p{N}])TP\.?\s?HCM(?![\p{L}\p{N}])/gu, "Thành phố Hồ Chí Minh"],
  [/(?<![\p{L}\p{N}])THCS(?![\p{L}\p{N}])/gu, "trung học cơ sở"],
  [/(?<![\p{L}\p{N}])THPT(?![\p{L}\p{N}])/gu, "trung học phổ thông"],
  [/(?<![\p{L}\p{N}])BTVN(?![\p{L}\p{N}])/gu, "bài tập về nhà"],
  [/(?<![\p{L}\p{N}])SGK(?![\p{L}\p{N}])/gu, "sách giáo khoa"],
  [/(?<![\p{L}\p{N}])GVCN(?![\p{L}\p{N}])/gu, "giáo viên chủ nhiệm"],
  [/(?<![\p{L}\p{N}])GV(?![\p{L}\p{N}])/gu, "giáo viên"],
  [/(?<![\p{L}\p{N}])HS(?![\p{L}\p{N}])/gu, "học sinh"],
  [/(?<![\p{L}\p{N}])BT(?![\p{L}\p{N}])/gu, "bài tập"],
  [/(?<![\p{L}\p{N}])ĐH(?![\p{L}\p{N}])/gu, "đại học"],
  [/(?<![\p{L}\p{N}])TP\./gu, "thành phố "],
  [/(?<![\p{L}\p{N}])[Vv][Dd]:?(?![\p{L}\p{N}])/gu, "ví dụ"],
  [/(?<![\p{L}\p{N}])v\.v\.?/gu, "vân vân"],
  [/(?<![\p{L}\p{N}])(?:ko|k)(?![\p{L}\p{N}])/gu, "không"],
  [/(?<![\p{L}\p{N}])(?:đc|dc)(?![\p{L}\p{N}])/gu, "được"],
  [/(?<![\p{L}\p{N}])vs(?![\p{L}\p{N}])/gu, "với"],
  [/(?<![\p{L}\p{N}])(?:OK|Ok|ok|okay|Okay)(?![\p{L}\p{N}])/gu, "ô kê"],
  [/(?<![\p{L}\p{N}])AI(?![\p{L}\p{N}])/gu, "ây ai"],
];

const EMOJI_RE = /[\p{Extended_Pictographic}\u{1F1E6}-\u{1F1FF}\u{1F3FB}-\u{1F3FF}\u20e3\ufe0e\ufe0f\u200d]/gu;
const EMOTICON_RE = /(?<![\p{L}\p{N}])(?:[:;=]-?[)(DPpOo3]|<3|\^\^|xD|XD)(?![\p{L}\p{N}])/gu;

function stripMarkdown(input: string): { text: string; technical: boolean; omitted: boolean } {
  let technical = false;
  // Code blocks and tables are never read out; the spoken copy points to the screen instead.
  let omitted = false;
  let text = input.replace(/```[\s\S]*?(?:```|$)/g, () => {
    technical = true;
    omitted = true;
    return "\n";
  });
  text = text.replace(/\$\$[\s\S]*?\$\$|\$[^$\n]{1,200}\$/g, (math) => {
    technical = true;
    return readLatex(math.replace(/\$/g, ""));
  });
  text = text
    .replace(/`([^`\n]{1,80})`/g, (_m, code: string) => {
      technical = true;
      return /\p{L}/u.test(code) && !/[{};=<>]/.test(code) ? code : "đoạn mã";
    })
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/\[([^\]]+)\]\((?:[^)]*)\)/g, "$1")
    .replace(/<\/?[a-z][^>]{0,120}>/gi, " ")
    .replace(/^\s{0,3}#{1,6}\s+(.*)$/gm, "$1.")
    .replace(/^\s{0,3}>\s?/gm, "")
    .replace(/^\s*(?:[-*_]\s*){3,}$/gm, "")
    .replace(/^\s*(?:[-*+•]|\d{1,2}[.)])\s+/gm, "");
  // Tables: drop separator rows, read cells as a list.
  if (/^\s*\|.*\|\s*$/m.test(text)) {
    technical = true;
    omitted = true;
    text = text
      .split("\n")
      .filter((line) => !/^\s*\|.*\|\s*$/.test(line))
      .join("\n");
  }
  text = text.replace(/(\*\*|__|~~)(.+?)\1/g, "$2").replace(/(?<![\p{L}\p{N}])[*_](\S(?:.*?\S)?)[*_](?![\p{L}\p{N}])/gu, "$1");
  return { text, technical, omitted };
}

function readLatex(math: string): string {
  return math
    .replace(/\\frac\{([^{}]*)\}\{([^{}]*)\}/g, "$1 phần $2")
    .replace(/\\sqrt\{([^{}]*)\}/g, "căn bậc hai của $1")
    .replace(/\\(?:times|cdot)/g, " nhân ")
    .replace(/\\div/g, " chia ")
    .replace(/\\(?:leq|le)\b/g, " nhỏ hơn hoặc bằng ")
    .replace(/\\(?:geq|ge)\b/g, " lớn hơn hoặc bằng ")
    .replace(/\\neq?\b/g, " khác ")
    .replace(/\\pi\b/g, " pi ")
    .replace(/\\[a-zA-Z]+/g, " ")
    .replace(/[{}]/g, " ");
}

function readMathAndNumbers(input: string): string {
  let text = input
    // Links and e-mail addresses are never read out.
    .replace(/\b[\w.+-]+@[\w-]+\.[\w.-]+\b/g, "địa chỉ email")
    .replace(/(?:https?:\/\/|www\.)[^\s)]+/gi, "đường liên kết")
    // Dates and times.
    .replace(/(?:(?<!\p{L})ngày\s+)?(?<![\p{L}\d])(\d{1,2})\/(\d{1,2})\/(\d{4})(?!\d)/giu, (m, d: string, mo: string, y: string) =>
      Number(d) >= 1 && Number(d) <= 31 && Number(mo) >= 1 && Number(mo) <= 12
        ? `ngày ${numberToWords(Number(d))} tháng ${numberToWords(Number(mo))} năm ${numberToWords(Number(y))}`
        : m,
    )
    .replace(/(ngày\s+)(\d{1,2})\/(\d{1,2})\b/gi, (m, lead: string, d: string, mo: string) =>
      Number(d) <= 31 && Number(mo) >= 1 && Number(mo) <= 12
        ? `${lead}${numberToWords(Number(d))} tháng ${numberToWords(Number(mo))}`
        : m,
    )
    .replace(/\b(\d{1,2}):(\d{2})\b/g, (m, h: string, mi: string) =>
      Number(h) <= 24 && Number(mi) < 60
        ? `${numberToWords(Number(h))} giờ${Number(mi) ? ` ${numberToWords(Number(mi))} phút` : ""}`
        : m,
    )
    .replace(/\b(\d{1,2})h(\d{2})\b/g, (m, h: string, mi: string) =>
      Number(h) <= 24 && Number(mi) < 60 ? `${numberToWords(Number(h))} giờ ${numberToWords(Number(mi))} phút` : m,
    )
    // Fractions such as 3/4 (a date needs "ngày" before it).
    .replace(/\b(\d{1,3})\/(\d{1,3})\b/g, (_m, a: string, b: string) => `${numberToWords(Number(a))} phần ${numberToWords(Number(b))}`)
    // Powers and roots.
    .replace(/([\p{L}\p{N})])\s?(?:\^2|²)/gu, "$1 bình phương")
    .replace(/([\p{L}\p{N})])\s?(?:\^3|³)/gu, "$1 lập phương")
    .replace(/([\p{L}\p{N})])\s?\^(\d{1,3})/gu, (_m, base: string, exp: string) => `${base} mũ ${numberToWords(Number(exp))}`)
    .replace(/√\s?/g, "căn bậc hai của ")
    .replace(/π/g, " pi ")
    .replace(/∞/g, " vô cực ")
    // Operators between numbers or letters.
    .replace(/(\d)\s*[x×*]\s*(?=\d)/g, "$1 nhân ")
    .replace(/(\d)\s*[÷:]\s*(?=\d)/g, "$1 chia ")
    .replace(/×/g, " nhân ")
    .replace(/÷/g, " chia ")
    .replace(/≈/g, " xấp xỉ ")
    .replace(/≠/g, " khác ")
    .replace(/≤|<=/g, " nhỏ hơn hoặc bằng ")
    .replace(/≥|>=/g, " lớn hơn hoặc bằng ")
    .replace(/(?<=[\p{L}\p{N}]\s?)<(?=\s?[\p{L}\p{N}])/gu, " nhỏ hơn ")
    .replace(/(?<=[\p{L}\p{N}]\s?)>(?=\s?[\p{L}\p{N}])/gu, " lớn hơn ")
    .replace(/(?:->|=>|→|⇒)/g, ", rồi ")
    // "5 - 3", "5−3" and "5-3=2" are subtraction; "5-10 phút" and "5–10" are ranges.
    .replace(/(\d)\s*−\s*(?=\d)|(\d)\s+-\s+(?=\d)|(\d)-(?=\d+\s*=)/g, (_m, a?: string, b?: string, c?: string) => `${a ?? b ?? c} trừ `)
    .replace(/(\d)\s?[-–]\s?(?=\d)/g, "$1 đến ")
    .replace(/\s=\s|(?<=\d)=(?=\d)/g, " bằng ")
    .replace(/(?<=[\p{L}\p{N})]\s?)\+(?=\s?[\p{L}\p{N}(])/gu, " cộng ")
    .replace(/~\s?(?=\d)/g, "khoảng ");
  // Numbers with a unit or a percent sign, then bare numbers.
  text = text.replace(
    /(?<![\p{L}\d])([-−]?\d+(?:[.,]\d+)*)\s?(km\/h|m\/s|km²|m²|cm²|m³|cm³|km|cm|mm|mg|ml|kg|°C|°|%|min|ph|[mglshpk])(?![\p{L}\d])/giu,
    (_m, num: string, unit: string) => {
      const words = unitWords(unit);
      return words ? `${readNumber(num)} ${words}` : `${readNumber(num)} ${unit}`;
    },
  );
  // A number written against a letter, such as "2x" or "7a", reads as "hai x", "bảy a".
  text = text.replace(/(?<![\p{L}\d])(\d+)([a-zA-Z])(?![\p{L}\d])/gu, (_m, num: string, letter: string) => `${readNumber(num)} ${letter}`);
  text = text.replace(/(?<![\p{L}\d])[-−]?\d+(?:[.,]\d+)*(?![\p{L}\d])/gu, (num) => readNumber(num));
  return text;
}

function tidy(input: string): string {
  return input
    .split(/\n+/)
    .map((line) => line.replace(/\s+/g, " ").trim())
    .filter(Boolean)
    .map((line) => (/[.!?…:;,]$/.test(line) ? line : `${line}.`))
    .join(" ")
    .replace(/\.{3,}/g, "…")
    .replace(/[&]/g, " và ")
    .replace(/@/g, " a còng ")
    .replace(/[#*_|~^`]/g, " ")
    .replace(/(?<=\p{L})\/(?=\p{L})/gu, " hoặc ")
    .replace(/[\\/]/g, " ")
    .replace(/\(\s*\)/g, " ")
    .replace(/\s+([,.!?…;:)])/g, "$1")
    .replace(/([(])\s+/g, "$1")
    .replace(/([,.!?…;:])(?=[\p{L}\p{N}])/gu, "$1 ")
    .replace(/([.!?…])\s*[.,;:]+/g, "$1")
    .replace(/,\s*,+/g, ",")
    .replace(/\s+/g, " ")
    .trim();
}

function sentences(text: string): string[] {
  return text.match(/[^.!?…]+(?:[.!?…]+|$)/g)?.map((s) => s.trim()).filter(Boolean) ?? [text];
}

/** Keeps whole sentences up to the limit and points to the screen for the rest. */
function summarize(text: string, maxChars: number, technical: boolean): SpokenText {
  const all = sentences(text);
  const budget = maxChars - SCREEN_TAIL.length - 1;
  const kept: string[] = [];
  let length = 0;
  for (const sentence of technical ? all.slice(0, 2) : all) {
    if (length + sentence.length + 1 > budget) break;
    kept.push(sentence);
    length += sentence.length + 1;
  }
  if (kept.length === 0) {
    const cut = all[0].slice(0, budget - 1);
    const atWord = cut.slice(0, Math.max(cut.lastIndexOf(" "), 1)).replace(/[,;:\s]+$/, "");
    kept.push(`${atWord}…`);
  }
  if (kept.length === all.length) return { text: kept.join(" "), summarized: false };
  return { text: `${kept.join(" ")} ${SCREEN_TAIL}`, summarized: true };
}

/**
 * Spoken Vietnamese for a Buddy line. Returns an empty text when nothing is
 * left to say (only emoji or symbols).
 */
export function toSpokenVietnamese(raw: string, maxChars = SPOKEN_MAX_CHARS): SpokenText {
  let text = raw.normalize("NFC").replace(/\r\n?/g, "\n");
  // Bracket tags and markup are never spoken: no invented emotion tags or SSML.
  text = text.replace(/\[(?![^\]]*\]\()[^\]\n]{0,60}\]/g, " ");
  const stripped = stripMarkdown(text);
  text = stripped.text
    .replace(/[\u0000-\u0009\u000b-\u001f\u007f-\u009f\u00ad\u200b\u200c\u200e\u200f\u2028-\u202e\u2060-\u206f\ufeff]/g, " ")
    .replace(EMOJI_RE, " ")
    .replace(EMOTICON_RE, " ");
  for (const [pattern, words] of ABBREVIATIONS) text = text.replace(pattern, words);
  text = tidy(readMathAndNumbers(text));
  const hasWords = /\p{L}/u.test(text);
  if (stripped.omitted) {
    // Code or a table was left out: say the prose briefly, then point to the screen.
    if (!hasWords) return { text: ONLY_SCREEN, summarized: true };
    const short = summarize(text, maxChars, true);
    return short.summarized ? short : { text: `${short.text} ${SCREEN_TAIL}`, summarized: true };
  }
  if (!hasWords) return { text: "", summarized: false };
  if (text.length <= maxChars && !(stripped.technical && sentences(text).length > 2)) {
    return { text, summarized: false };
  }
  return summarize(text, maxChars, stripped.technical);
}
