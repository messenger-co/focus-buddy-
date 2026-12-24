import { dm, weekday } from "../research/labels";
import { vietnamDay } from "../state";

/** The day a letter was sent, as it is written at the head of one: "Thứ Năm, 24/12". */
export const letterDay = (at: string): string => {
  const day = vietnamDay(Date.parse(at));
  return `${weekday(day)}, ${dm(day)}`;
};
