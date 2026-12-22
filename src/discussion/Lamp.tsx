import { BookA, BookOpen, CalendarCheck, DraftingCompass, FlaskConical, LampDesk, Lightbulb, Palette, Puzzle, ShieldCheck, type LucideIcon } from "lucide-react";

const ICONS: Record<string, LucideIcon> = {
  "tu-hoc": LampDesk,
  "go-bai": Puzzle,
  "meo-hoc": Lightbulb,
  "on-thi": CalendarCheck,
  toan: DraftingCompass,
  "khoa-hoc": FlaskConical,
  "tieng-anh": BookA,
  "doc-sach": BookOpen,
  "so-thich": Palette,
  "noi-quy": ShieldCheck,
};

/**
 * A room's window. Its light is on while somebody is inside. "me" stands for
 * this student alone, which only counts where the open room is on screen too.
 */
export default function Lamp({ room, lit }: { room?: string; lit: boolean | "me" }) {
  const Icon = room ? ICONS[room] : undefined;
  return (
    <span className="tl-lamp" data-lit={lit === "me" ? "me" : lit ? "" : undefined} aria-hidden="true">
      {Icon && <Icon size={20} />}
    </span>
  );
}
