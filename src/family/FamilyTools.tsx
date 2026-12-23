import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { setScreenTools, type ResearchData, type ScreenTool } from "../research/store";
import { useResearch } from "../research/useResearch";
import { Pick } from "../ui/Pick";
import { reasonText } from "./FamilyRules";
import { SCREEN_TOOL_INFO } from "./pledgeText";
import ToolArt from "./ToolArt";

const GROUPS = [
  { title: "Có sẵn trong máy của em", tools: ["digitalWellbeing", "screenTime"] },
  { title: "Bố mẹ cài để cùng theo dõi", tools: ["familyLink", "qustodio"] },
] as const;

/** The four screen-time tools the report's team shows families how to set up. */
export default function FamilyTools({ data }: { data: ResearchData }) {
  const [, update] = useResearch();
  const [error, setError] = useState("");
  const used = data.family.tools;
  const set = (tool: ScreenTool, on: boolean) => {
    try {
      update((old) => setScreenTools(old, on ? [...old.family.tools, tool] : old.family.tools.filter((t) => t !== tool)));
      setError("");
    } catch (reason) {
      setError(reasonText(reason));
    }
  };
  return (
    <>
      <div className="ui-head">
        <h2 className="ui-h2">Công cụ quản lý thời gian màn hình</h2>
        <p className="ui-lead">
          Chọn một công cụ hợp với máy của em rồi cài cùng cha mẹ. Tên các mục cài đặt có thể khác nhau tùy hãng điện
          thoại và phiên bản hệ điều hành.
        </p>
      </div>
      <div className="ft">
        {GROUPS.map(({ title, tools }) => (
          <section key={title} aria-label={title}>
            <h3 className="ui-h3">{title}</h3>
            <ul className="ft-cards">
              {tools.map((tool) => {
                const info = SCREEN_TOOL_INFO[tool];
                const on = used.includes(tool);
                return (
                  <li key={tool} className="ft-card" data-on={on || undefined}>
                    <div className="ft-picture">
                      <ToolArt tool={tool} />
                      {on && <span className="ui-chip">Đang dùng</span>}
                    </div>
                    <div className="ft-text">
                      <h4 className="ui-h4">{info.name}</h4>
                      <p className="ft-on">{info.on}</p>
                      <p className="ui-p">{info.text}</p>
                    </div>
                    {data.consent.granted && (
                      <Pick title="Gia đình em đang dùng" on={on} onChange={(now) => set(tool, now)} />
                    )}
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
      </div>
      {error && (
        <p className="ui-alert" role="alert">
          {error}
        </p>
      )}
      <div className="ft-diary">
        <p className="ui-lead">
          Mỗi ngày trong Nhật ký Dấu chân số, em ghi số phút công cụ hiển thị để so với thời gian em tự nhớ.
        </p>
        <Link className="ui-btn" to="/nghien-cuu#nhat-ky">
          Mở nhật ký
          <ArrowRight size={19} className="ui-go" aria-hidden="true" />
        </Link>
      </div>
    </>
  );
}
