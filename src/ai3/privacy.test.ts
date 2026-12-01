import { describe, expect, it } from "vitest";
import { findPersonalInfo } from "./privacy";

describe("privacy check before asking the AI", () => {
  it("spots phone numbers and emails", () => {
    expect(findPersonalInfo("Số mình là 0912 345 678 nhé")).toBe("phone");
    expect(findPersonalInfo("call +84 912345678")).toBe("phone");
    expect(findPersonalInfo("mail mình: an.nguyen@example.com")).toBe("email");
  });
  it("leaves ordinary study questions alone", () => {
    for (const text of [
      "Giải phương trình 2x + 3 = 11",
      "Tính 125 × 48 rồi chia cho 6",
      "Năm 1945 có sự kiện gì?",
      "Số pi bằng 3.14159265",
    ])
      expect(findPersonalInfo(text), text).toBeNull();
  });
});
