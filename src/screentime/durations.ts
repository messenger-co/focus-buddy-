/*
 * Finds the total on a picture of the phone's own screen-time page, among everything else that is
 * written there: the average, the time of every app, the clock in the corner.
 */

/** One line the reader saw, and how tall its letters are. */
export type SeenLine = { text: string; height: number };

/** Letters a reader takes for digits when they touch a digit. (No lookbehind: older iPhones cannot read it.) */
const alike = (signs: string) => signs.replace(/[oOQ]/g, "0").replace(/[lI|]/g, "1");
const digits = (text: string) =>
  text
    .replace(/(\d)([oOQlI|]+)(?![\p{L}])/gu, (_, digit: string, signs: string) => digit + alike(signs))
    .replace(/(^|[^\p{L}])([oOQlI|]+)(?=\d)/gu, (_, before: string, signs: string) => before + alike(signs));

const HOURS = "(?:giờ|gio|giò|giở|gi[oờơòóởỡợ]{1,2}|tiếng|hours?|hrs?|h)";
const MINUTES = "(?:phút|phut|phú[tl]|ph|minutes?|mins?|m|p)";
const BOTH = new RegExp(`(^|[^\\d:.,])(\\d{1,2})\\s*${HOURS}(?![\\p{L}])[\\s,.]*(?:(\\d{1,2})\\s*${MINUTES}(?![\\p{L}]))?`, "giu");
const ALONE = new RegExp(`(?:^|[^\\d:.,])(\\d{1,3})\\s*${MINUTES}(?![\\p{L}])`, "giu");
const AVERAGE = /trung\s*b[iìỉ]nh|average|\bavg\b|mỗi ngày|hàng ngày|hằng ngày|daily/iu;

/** Letters are never taller than this share of the picture's width; what is, is a bar of a chart taken for a letter. */
const TALLEST = 0.11;

type Length = { minutes: number; /** Only hours, no minutes: a round total, or a mark under a chart. */ bare: boolean };
type Found = Length & { height: number; average: boolean };

/** Every length of time in one line. */
export function lengthsIn(line: string): Length[] {
  const text = digits(line.normalize("NFC"));
  const found: Length[] = [];
  const rest = text.replace(BOTH, (_, _before: string, hours: string, minutes?: string) => {
    const total = Number(hours) * 60 + Number(minutes ?? 0);
    // "06 giờ" is a time of day.
    if (total <= 1440 && Number(minutes ?? 0) < 60 && !(minutes === undefined && hours.startsWith("0"))) found.push({ minutes: total, bare: minutes === undefined });
    return " ";
  });
  for (const [, minutes] of rest.matchAll(ALONE)) if (Number(minutes) < 60) found.push({ minutes: Number(minutes), bare: false });
  return found;
}

export type Reading = {
  /** In minutes, the likeliest first. */
  totals: number[];
  /** The large number is the average of a week: the picture shows the wrong page. */
  average: boolean;
};

/**
 * What the picture says. The total of the day is written larger than anything else; an average is
 * not what is asked for, and an app never takes longer than the total.
 */
export function totalsIn(lines: readonly SeenLine[], width: number): Reading {
  const seen = lines.filter((line) => line.height <= width * TALLEST).map((line) => ({ ...line, text: line.text.normalize("NFC") }));
  const found: Found[] = seen.flatMap((line, i) => {
    const near = `${seen[i - 1]?.text ?? ""} ${line.text}`;
    return lengthsIn(line.text).map((one) => ({ ...one, height: line.height, average: AVERAGE.test(near) }));
  });
  const tallest = Math.max(0, ...found.map((one) => one.height));
  const isLarge = (one: Found) => one.height >= tallest * 0.72;
  const large = found.filter(isLarge);
  const rank = (one: Found) => (one.average ? 0 : 2) + (isLarge(one) ? 1 : 0);
  const order = found.filter((one) => one.minutes > 0 && (!one.bare || isLarge(one))).sort((a, b) => rank(b) - rank(a) || b.minutes - a.minutes);
  return {
    totals: [...new Set(order.map((one) => one.minutes))].slice(0, 4),
    average: large.length > 0 && large.every((one) => one.average),
  };
}

/** Two looks at one picture. Where they differ, both numbers stand at the head of the list, for the student to pick from. */
export const together = (first: Reading, second: Reading): Reading => ({
  totals: [...new Set([...first.totals.slice(0, 1), ...second.totals.slice(0, 1), ...first.totals, ...second.totals])].slice(0, 4),
  average: first.average || second.average,
});
