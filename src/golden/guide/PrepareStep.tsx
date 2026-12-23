import { useMemo, useState } from "react";
import { Check, Play, Printer, RotateCcw } from "lucide-react";
import NightScene from "../../ui/scene/NightScene";
import { Segmented } from "../../ui/Segmented";
import FamilyRoomCard from "../FamilyRoomCard";
import { CHECKLIST, GOLDEN_CURRENT_STEP_ID, type CheckId, type Flow } from "../flow";
import type { Supports } from "../supports";
import { TASK_TYPES, textOf, type FocusTask } from "../taskBank";
import TaskArt from "../TaskArt";
import { detectDevicePlatform, DEVICE_DND_GUIDES, type DevicePlatform } from "../deviceGuides";
import SessionRing from "./SessionRing";

const CHECKS: Record<CheckId, { name: string; note: string }> = {
  dnd: { name: "Tắt thông báo", note: "Bật Không làm phiền hoặc tắt âm." },
  away: { name: "Cất máy ngoài tầm mắt", note: "Úp điện thoại, máy tính bảng xuống hoặc để ở phòng khác." },
  materials: { name: "Đủ đồ dùng", note: "Xem mục “Cần có” trên tờ bài." },
  copied: { name: "Đã đọc kỹ các bước", note: "Hoặc đã chép, đã in ra giấy." },
};

/** The task on paper: read here, copied by hand, or printed as it stands. */
export function PrintSheet({ task }: { task: FocusTask }) {
  return (
    <article className="gf-print" data-ground="paper">
      <header>
        <TaskArt id={task.id} />
        <div>
          <h3 className="ui-h3">{textOf(task.title)}</h3>
          <p className="ui-small">
            {textOf(TASK_TYPES[task.type])}, độ khó {task.difficulty} trên 3, 20 phút
          </p>
        </div>
      </header>
      <p>
        <strong>Cần có:</strong> {textOf(task.materials)}.
      </p>
      <ol>
        {task.steps.map((s, i) => (
          <li key={i}>{textOf(s)}</li>
        ))}
      </ol>
      <p>
        <strong>Tự kiểm tra:</strong> {textOf(task.check)}
      </p>
      <p>
        <strong>Hết giờ:</strong> dừng bút ngay, kể cả đang giữa câu. Phiên sau em viết tiếp từ câu đó.
      </p>
      <section className="gf-tally" aria-labelledby="gf-tally-title">
        <h4 id="gf-tally-title" className="ui-h4">
          Lề đếm vạch
        </h4>
        <p>Mỗi lần thấy muốn, gạch một vạch vào dòng tương ứng rồi quay lại bài ngay.</p>
        <dl>
          <div>
            <dt>Muốn cầm điện thoại</dt>
            <dd aria-hidden="true" />
          </div>
          <div>
            <dt>Nghĩ sang việc khác</dt>
            <dd aria-hidden="true" />
          </div>
        </dl>
        <p className="gf-tally-copy">Không in được? Kẻ hai dòng này ở lề tờ giấy em làm bài.</p>
      </section>
    </article>
  );
}

/** Three short steps for the student's own device; the others are one press away. */
function QuietGuide({ open }: { open: boolean }) {
  const here = useMemo(() => detectDevicePlatform(), []);
  const [device, setDevice] = useState<DevicePlatform>(here);
  const guide = DEVICE_DND_GUIDES.find((d) => d.id === device) ?? DEVICE_DND_GUIDES[0];
  return (
    <details className="ui-why gs-quiet" open={open || undefined}>
      <summary>Cách bật Không làm phiền</summary>
      <Segmented
        label="Thiết bị của em"
        value={device}
        options={DEVICE_DND_GUIDES.map((d) => ({ id: d.id, label: d.label }))}
        onChange={setDevice}
      />
      <ol key={device}>
        {guide.stepsVi.map((step, i) => (
          <li key={i}>{step}</li>
        ))}
      </ol>
      <p>{guide.tipVi}</p>
    </details>
  );
}

/**
 * Step 2: the task sheet on the desk and four things to tick. Each tick closes
 * one part of the ring; when it is whole the kernels gather and the start opens.
 */
export default function PrepareStep({
  task,
  flow,
  setFlow,
  supports,
  online,
  blocked,
  onStart,
}: {
  task: FocusTask;
  flow: Flow;
  setFlow: (change: (old: Flow) => Flow) => void;
  supports: Supports;
  online: boolean;
  /** Another session is running, or progress is still loading. */
  blocked: boolean;
  onStart: () => void;
}) {
  const left = CHECKLIST.length - flow.checks.length;
  const ready = left === 0;
  const toggle = (id: CheckId, on: boolean) =>
    setFlow((f) => ({
      ...f,
      checks: on ? [...new Set([...f.checks, id])] : f.checks.filter((c) => c !== id),
    }));
  return (
    <section className="gs-prepare" id={GOLDEN_CURRENT_STEP_ID} aria-labelledby="gf-prepare">
      <div className="gs-intro">
        <h2 id="gf-prepare" className="ui-h2" tabIndex={-1}>
          Bước 2: Cất điện thoại
        </h2>
        <p className="ui-lead">Đọc tờ bài, rồi tích đủ bốn việc. Xong là bắt đầu được.</p>
      </div>
      <div className="gs-desk" data-ground="night" data-panel="">
        <NightScene />
        <div className="gs-paper">
          <PrintSheet task={task} />
          <div className="ui-actions">
            <button type="button" className="ui-btn" data-kind="line" data-size="sm" onClick={() => window.print()}>
              <Printer size={18} aria-hidden="true" />
              In tờ bài
            </button>
            <button
              type="button"
              className="ui-btn"
              data-kind="line"
              data-size="sm"
              onClick={() => setFlow((f) => ({ ...f, stage: "choose", checks: [] }))}
            >
              <RotateCcw size={17} aria-hidden="true" />
              Đổi bài khác
            </button>
          </div>
        </div>

        <div className="gs-ready">
          <SessionRing gathered={ready} parts={CHECKLIST.length} lit={flow.checks.length} state={ready ? "ready" : "waiting"}>
            <span role="status">
              <strong>{ready ? "Sẵn sàng" : `Còn ${left} việc`}</strong>
            </span>
          </SessionRing>
          <fieldset className="gs-checks">
            <legend className="ui-sr">Trước khi bắt đầu</legend>
            {CHECKLIST.map((id) => {
              const on = flow.checks.includes(id);
              return (
                <div key={id} data-on={on || undefined}>
                  <label>
                    <input type="checkbox" checked={on} onChange={(e) => toggle(id, e.target.checked)} />
                    <i aria-hidden="true">
                      <Check size={18} strokeWidth={3.2} />
                    </i>
                    <span>
                      <strong>{CHECKS[id].name}</strong>
                      <small>{CHECKS[id].note}</small>
                    </span>
                  </label>
                  {id === "dnd" && <QuietGuide key={on ? "done" : "todo"} open={supports.reminder && !on} />}
                </div>
              );
            })}
          </fieldset>
          <FamilyRoomCard online={online} />
          {!supports.clock && (
            <p className="ui-note" role="note">
              Tuần này em tự canh giờ: xem đồng hồ thật lúc bắt đầu, làm đủ 20 phút rồi bấm “Em đã xong”. App không báo
              hết giờ.
            </p>
          )}
          <button
            type="button"
            className="ui-btn gs-start"
            data-kind="gold"
            data-size="lg"
            data-buddy-avoid=""
            disabled={!ready || blocked}
            onClick={onStart}
          >
            <Play size={20} aria-hidden="true" />
            Bắt đầu 20 phút
          </button>
        </div>
      </div>
    </section>
  );
}
