/**
 * Shares of students (per cent) from the research team's report: the survey of
 * students at 3 THCS schools before (N = 1.338) and after (N = 1.332) the
 * 7-week intervention. Copied from the report; none is computed from app data.
 * The homepage chart and the daily feed both read this list.
 */
export const REPORTED_SHARES = [
  {
    id: "focus",
    label: "Tự đánh giá tập trung tốt và rất tốt",
    before: 39.5,
    after: 67.5,
  },
  {
    id: "under1h",
    label: "Giải trí trên thiết bị số dưới 1 giờ/ngày",
    before: 46.8,
    after: 59.83,
  },
  {
    id: "measures",
    label: "Thường xuyên thực hiện biện pháp phòng tránh",
    before: 29.7,
    after: 48.8,
  },
  {
    id: "over2h",
    label: "Giải trí từ 2 giờ/ngày trở lên (càng thấp càng tốt)",
    before: 13.5,
    after: 5.03,
  },
] as const;

/** Where the shares come from, as shown next to them. */
export const REPORTED_SAMPLE =
  "Khảo sát của nhóm ở 3 trường THCS: 1.338 học sinh trả lời trước và 1.332 học sinh trả lời sau 7 tuần.";
