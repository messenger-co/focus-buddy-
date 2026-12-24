import { describe, expect, it } from "vitest";
import { addressed } from "./reader";

const teacher = (text: string) => addressed(text, "teacher");

describe("the way the site speaks to whoever reads it", () => {
  it("leaves every sentence as it is for a student", () => {
    expect(addressed("Em viết câu hỏi của em.", "student")).toBe("Em viết câu hỏi của em.");
  });

  it("never calls a teacher \"em\"", () => {
    expect(teacher("Em viết câu hỏi của em.")).toBe("Thầy cô viết câu hỏi của thầy cô.");
    expect(teacher("Chọn giúp em")).toBe("Chọn giúp thầy cô");
    expect(teacher("Trợ lý AI đang bật: em hỏi được ngay.")).toBe("Trợ lý AI đang bật: thầy cô hỏi được ngay.");
    expect(teacher("Việc của em (em chọn)")).toBe("Việc của thầy cô (thầy cô chọn)");
  });

  it("keeps the \"em\" that means the students", () => {
    for (const text of ["Kết quả của các em", "Quét mã trên máy của từng em", "1.338 em trả lời, 75% em làm lại", "Trong khảo sát, em nào xem video ngắn càng lâu", "Mỗi em một mã", "xem thêm"])
      expect(teacher(text)).toBe(text);
  });
});
