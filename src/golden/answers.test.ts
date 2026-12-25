import { describe, expect, it } from "vitest";
import { ANSWERS } from "./answers";
import { TASK_BANK } from "./taskBank";

describe("the reference answers", () => {
  const own = TASK_BANK.filter((task) => !task.challengeId).map((task) => task.id);

  it("are there for every task of the app's own, and for no other", () => {
    expect(Object.keys(ANSWERS).sort()).toEqual([...own].sort());
  });

  it("say what the example is about, then give one of some substance", () => {
    for (const [id, [about, ...lines]] of Object.entries(ANSWERS)) {
      expect(about, id).toMatch(/^Ví dụ/);
      expect(lines.length, id).toBeGreaterThanOrEqual(2);
      expect(lines.join(" ").length, id).toBeGreaterThan(110);
      expect(new Set(lines).size, id).toBe(lines.length);
      for (const line of lines) expect(line.length, `${id}: ${line}`).toBeLessThan(330);
    }
  });

  it("keep the count that the task asks for", () => {
    const words = (text: string) => text.split(/\s+/).length;
    const sentences = (text: string) => text.replace(/^[^:]*: /, "").match(/[^.?!]+[.?!]+/g)?.length;
    const line = (id: string, start: string) => ANSWERS[id].find((one) => one.startsWith(start))!;
    expect(words(ANSWERS["doc-40-chu"][1])).toBe(40);
    expect(ANSWERS["doc-tom-tat"].slice(1)).toHaveLength(5);
    expect(sentences(line("doc-tho-cham", "Năm câu"))).toBe(5);
    expect(sentences(line("doc-hai-nhan-vat", "Năm câu"))).toBe(5);
    expect(sentences(line("quan-sat-bau-troi", "Bốn câu"))).toBe(4);
    expect(sentences(line("nho-duong-den-truong", "Năm câu"))).toBe(5);
    expect(sentences(line("nho-ban-do-trong", "Bốn câu"))).toBe(4);
    expect(sentences(line("tu-duy-nguyen-nhan", "Bốn câu"))).toBe(4);
    expect(sentences(line("tu-duy-hai-ben", "Năm câu"))).toBe(5);
    expect(sentences(line("dia-hai-vung", "Bốn câu"))).toBe(4);
    for (const title of ANSWERS["doc-dat-ten-doan"].slice(1)) expect(words(title.replace(/^Đoạn \d: /, ""))).toBeLessThanOrEqual(6);
    expect(line("quan-sat-nguoi-lam-viec", "12 động tác").split(",")).toHaveLength(12);
    // The task forbids the word.
    expect(line("quan-sat-bau-troi", "Bốn câu")).not.toContain("đẹp");
  });
});
