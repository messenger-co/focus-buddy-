import { Flame, Heart, Lightbulb, Target, ThumbsUp, type LucideIcon } from "lucide-react";
import type { REACTION_EMOJIS } from "./discordTypes";

/** What each saved reaction says. The keys are the ones already in the room's history. */
export const REACTIONS: { key: (typeof REACTION_EMOJIS)[number]; say: string; Icon: LucideIcon; tone: string }[] = [
  { key: "👍", say: "Đồng ý", Icon: ThumbsUp, tone: "blue" },
  { key: "💡", say: "Ý hay", Icon: Lightbulb, tone: "gold" },
  { key: "🎯", say: "Đúng rồi", Icon: Target, tone: "green" },
  { key: "🔥", say: "Cố lên", Icon: Flame, tone: "orange" },
  { key: "❤️", say: "Cảm ơn", Icon: Heart, tone: "red" },
];
