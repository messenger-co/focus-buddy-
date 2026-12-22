import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Smartphone, TabletSmartphone, UserCheck, Users } from "lucide-react";
import { setScreenTools, type ResearchData, type ScreenTool } from "../research/store";
import { useResearch } from "../research/useResearch";
import { Fold } from "../ui/Fold";
import { Pick } from "../ui/Pick";
import { reasonText } from "./FamilyRules";
import { SCREEN_TOOL_INFO } from "./pledgeText";

const GROUPS = [
  { title: "Có sẵn trong máy của em", tools: [["digitalWellbeing", Smartphone], ["screenTime", TabletSmartphone]] },
  { title: "Bố mẹ cài để cùng theo dõi", tools: [["familyLink", Users], ["qustodio", UserCheck]] },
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
            <div className="ui-folds">
              {tools.map(([tool, Icon]) => {
                const info = SCREEN_TOOL_INFO[tool];
                return (
                  <Fold
                    key={tool}
                    icon={
                      <span className="ui-row-icon" aria-hidden="true">
                        <Icon size={23} />
                      </span>
                    }
                    title={info.name}
                    note={info.on}
                    aside={used.includes(tool) && <span className="ui-chip">Đang dùng</span>}
                  >
                    <p className="ui-p">{info.text}</p>
                    {data.consent.granted && (
                      <Pick title="Gia đình em đang dùng" on={used.includes(tool)} onChange={(on) => set(tool, on)} />
                    )}
                  </Fold>
                );
              })}
            </div>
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
