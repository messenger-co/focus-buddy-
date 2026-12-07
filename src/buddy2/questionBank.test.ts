import { beforeEach, describe, expect, it } from "vitest";
import {
  CHATBOT_CHALLENGE_BANK,
  CURATED_QUESTION_BANK_CHIPS,
  buildGroundedAssistantReply,
  detectDirectNavigationIntent,
  extractSafeNavActions,
  formatChallengeMarkdown,
  isRouteAvailable,
  matchChallengeBank,
  matchStudyQuestion,
  sessionRoutineReply,
  stripNavMarkers,
} from "./questionBank";

describe("Student Question Bank, 20-Minute Challenges & Safe Navigation", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("answers 'how to focus when studying literature' and Vietnamese Literature questions with pinpoint subject strategies", () => {
    const en = matchStudyQuestion("how to focus when studying literature", true, "/");
    expect(en).not.toBeNull();
    expect(en!.entry.id).toBe("focus-literature");
    expect(en!.shortMessage.toLowerCase()).toMatch(/literature|pencil|outline/);
    expect(en!.detailedMessage.toLowerCase()).toContain("literature");
    expect(en!.route).toBe("/tap-trung-vang");

    const vi = matchStudyQuestion("Làm sao tập trung khi học Ngữ văn?", false, "/");
    expect(vi).not.toBeNull();
    expect(vi!.entry.id).toBe("focus-literature");
    expect(vi!.shortMessage).toMatch(/Văn|bút chì|dàn ý/i);

    const grounded = buildGroundedAssistantReply("how to focus when studying literature", true, "/");
    expect(grounded.content).toContain("Literature");
    expect(grounded.content).toContain("pencil");
    expect(grounded.actions.map((a) => a.route)).toContain("/tap-trung-vang");
  });

  it("matches Math, English, Science, History/Geography, and Popcorn Brain accurately without false matches", () => {
    expect(matchStudyQuestion("How to focus when studying math?", true)?.entry.id).toBe("focus-math");
    expect(matchStudyQuestion("Cách học từ vựng Tiếng Anh đỡ quên", false)?.entry.id).toBe("focus-english");
    expect(matchStudyQuestion("Làm sao nhớ bài Khoa học tự nhiên?", false)?.entry.id).toBe("focus-science");
    expect(matchStudyQuestion("Cách học Lịch sử không học vẹt", false)?.entry.id).toBe("focus-history-geo");

    const popcorn = matchStudyQuestion("Não bỏng ngô Popcorn Brain có phải bệnh không?", false);
    expect(popcorn?.entry.id).toBe("popcorn-brain-explain");
    expect(popcorn?.shortMessage).toMatch(/KHÔNG phải chẩn đoán bệnh/i);
    expect(popcorn?.route).toBe("/popcorn-detox");

    // Unrelated chitchat must NOT falsely match a subject entry
    expect(matchStudyQuestion("Tên cậu nghĩa là gì?", false)).toBeNull();
  });

  it("contains all 11 teacher-authored 20-Minute Challenges from CAU_HOI_CHATBOT with verified rubrics", () => {
    expect(CHATBOT_CHALLENGE_BANK.map((c) => c.number)).toEqual([
      1, 2, 3, 5, 6, 7, 8, 9, 10, 11, 12,
    ]);
    for (const ch of CHATBOT_CHALLENGE_BANK) {
      expect(ch.questions).toHaveLength(5);
      expect(ch.scenario.length).toBeGreaterThan(40);
      expect(ch.takeaway.length).toBeGreaterThan(10);
    }

    const ch12 = matchChallengeBank("Cho mình làm thử thách 12 não bỏng ngô");
    expect(ch12?.challenge.number).toBe(12);
    expect(ch12?.wantsRubric).toBe(false);
    const md12 = formatChallengeMarkdown(ch12!.challenge, false, false);
    expect(md12).toContain("5 nhiệm vụ thử thách");
    expect(md12).toContain("20 phút tập trung vàng");

    const rubric12 = matchChallengeBank("Đáp án thử thách 12 Popcorn Brain");
    expect(rubric12?.challenge.number).toBe(12);
    expect(rubric12?.wantsRubric).toBe(true);
    expect(formatChallengeMarkdown(rubric12!.challenge, true, false)).toContain("10,5 giờ");

    const ch9 = matchChallengeBank("Đáp án thử thách 9 đuối nước");
    expect(ch9?.challenge.number).toBe(9);
    expect(formatChallengeMarkdown(ch9!.challenge, true, false)).toContain("18 phút");
  });

  it("detects direct navigation intents and strictly enforces route allowlist and beta gates", () => {
    const detox = detectDirectNavigationIntent("Mở giúp mình trang giải mã popcorn brain", false, "/");
    expect(detox?.destination.route).toBe("/popcorn-detox");

    const golden = detectDirectNavigationIntent("Take me to 20-Minute Golden Focus", true, "/");
    expect(golden?.destination.route).toBe("/tap-trung-vang");

    // Disabled beta route must never be offered
    expect(isRouteAvailable("/am-nhac")).toBe(false);
    expect(detectDirectNavigationIntent("Open study music", true, "/")).toBeNull();

    // Enabling beta music unlocks /am-nhac safely
    localStorage.setItem("focus-buddy-beta-v1", JSON.stringify({ music: true }));
    expect(isRouteAvailable("/am-nhac")).toBe(true);
    expect(detectDirectNavigationIntent("Open study music", true, "/")?.destination.route).toBe("/am-nhac");
    localStorage.removeItem("focus-buddy-beta-v1");

    // Unsafe routes and non-allowlisted paths are always stripped/rejected
    const raw =
      "Hãy đọc bằng bút chì nhé.\n[[NAV:/tap-trung-vang]] [[NAV:/admin-hack]] [[NAV:javascript:alert(1)]]";
    expect(stripNavMarkers(raw)).toBe("Hãy đọc bằng bút chì nhé.");
    const actions = extractSafeNavActions("Học Văn", raw, false, "/");
    expect(actions.map((a) => a.route)).toEqual(["/tap-trung-vang"]);

    // Never suggests navigating to the page already open
    expect(extractSafeNavActions("Học Văn", raw, false, "/tap-trung-vang")).toEqual([]);
    expect(CURATED_QUESTION_BANK_CHIPS.length).toBeGreaterThanOrEqual(20);
  });
});

describe("Chatbot routine replies without the AI", () => {
  it("answers the task request and the session report honestly, with the golden page", () => {
    const task = buildGroundedAssistantReply("Giao cho mình một nhiệm vụ 20 phút", false, "/");
    expect(task.content).toContain("Ngắt nhiễu");
    expect(task.content).toContain("đặt điện thoại ngoài tầm nhìn");
    expect(task.actions.map((a) => a.route)).toEqual(["/tap-trung-vang"]);

    const report = buildGroundedAssistantReply(
      "Báo cáo phiên 20 phút của mình\n- Nhiệm vụ: Đọc hiểu văn bản\n- Kết quả (số câu đúng hoặc phần làm xong): 4/5",
      false,
      "/tap-trung-vang",
    );
    expect(report.content).toContain("chưa phải nhận xét của AI");
    expect(report.content).toContain("tự đánh giá");
    expect(report.actions).toEqual([]);

    expect(sessionRoutineReply("My 20-minute session report\n- Task: reading", true)).toContain("not AI feedback");
    expect(sessionRoutineReply("Give me a 20-minute task", true)).toContain("Do Not Disturb");
    expect(sessionRoutineReply("Làm sao tập trung khi học Ngữ văn?", false)).toBeNull();
  });
});
