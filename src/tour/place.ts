export type Box = { x: number; y: number; w: number; h: number };
export type Point = { x: number; y: number };
export type Side = "left" | "right" | "up" | "down";

export type Layout = {
  /** Where the page has to be scrolled to. */
  top: number;
  light: Box;
  card: Point;
  buddy: Point;
  /** Which way Buddy points: from where he stands to the light. */
  side: Side;
  /** Where the tail of the card is, towards Buddy. */
  tail: "left" | "right" | "top";
  /** How much of a tall thing is still below the light: the page can be scrolled on by this much to show the rest. */
  more: number;
};

const EDGE = 16;
const GAP = 22;
const clamp = (v: number, low: number, high: number) => Math.max(low, Math.min(Math.max(low, high), v));

/**
 * Where everything stands for one stop. The page is scrolled so that the thing
 * and the card about it are both in sight; the card goes under the light, over
 * it or beside it, and on a phone it always lies at the bottom, by the thumb.
 */
export function layout({
  thing,
  room,
  up = 0,
  still = false,
  self = false,
  screen,
  head,
  floor,
  scroll,
  longest,
  card,
  buddy,
}: {
  /** The thing as it is on the screen now. */
  thing: Box;
  room: number;
  /** Extra room at the top, for something that sticks out of the thing. */
  up?: number;
  still?: boolean;
  self?: boolean;
  screen: { w: number; h: number };
  /** Bottom edge of the bar at the top, and top edge of the bar of the phone. */
  head: number;
  floor: number;
  scroll: number;
  /** The page cannot be scrolled further than this. */
  longest: number;
  card: { w: number; h: number };
  /** Buddy's size. */
  buddy: number;
}): Layout {
  const narrow = screen.w < 760;
  const tall = thing.h + room * 2;
  const low = still ? 0 : head;
  // On a phone Buddy looks out from behind the card, so he needs a little room over it.
  const peek = Math.round(buddy * 0.74);
  const dock = floor - (narrow ? 12 : EDGE) - card.h - up;

  let top = scroll;
  if (!still) {
    const space = narrow ? dock - peek - head : floor - head;
    const need = narrow ? tall : tall + GAP + card.h;
    const above = need + 40 <= space ? (space - need) / 2 : narrow ? 12 : 20;
    top = clamp(thing.y + scroll - room - head - above, 0, longest);
  }
  const y = thing.y + scroll - top;
  const light: Box = { x: thing.x - room, y: y - room - up, w: thing.w + room * 2, h: tall + up };
  const end = light.y + light.h;
  const more = () => {
    const rest = end - (light.y + light.h);
    return still || rest < 28 ? 0 : Math.max(0, Math.min(rest, longest - top));
  };

  // The light stays on the screen, whatever the size of the thing.
  const trim = (bottom: number) => {
    const x = Math.max(6, light.x);
    const from = Math.max(self ? 6 : low + (still ? 6 : 8), light.y);
    light.w = Math.min(light.x + light.w, screen.w - 6) - x;
    light.h = Math.max(48, Math.min(light.y + light.h, bottom) - from);
    light.x = x;
    light.y = from;
  };

  if (narrow) {
    trim(still ? screen.h - 4 : dock - peek - 4);
    const at = { x: (screen.w - card.w) / 2, y: dock };
    const stand = { x: screen.w - buddy - 20, y: dock - peek };
    return { top, light, card: at, buddy: stand, side: pointing(stand, buddy, light), tail: "top", more: more() };
  }

  trim(still ? screen.h - 4 : floor - 6);
  const beside = self ? 0 : buddy + 14;
  const group = { w: beside + card.w, h: Math.max(card.h, self ? 0 : buddy) };
  const midX = clamp(light.x + light.w / 2 - group.w / 2, EDGE, screen.w - EDGE - group.w);
  const midY = clamp(light.y + light.h / 2 - group.h / 2, low + 12, floor - EDGE - group.h);
  const spots: Point[] = self
    ? [{ x: light.x - GAP - group.w, y: clamp(light.y + light.h - group.h, low + 12, floor - EDGE - group.h) }]
    : [
        { x: light.x + light.w + GAP, y: midY },
        { x: midX, y: light.y + light.h + GAP },
        { x: midX, y: light.y - GAP - group.h },
        { x: light.x - GAP - group.w, y: midY },
      ];
  const fits = (p: Point) =>
    p.x >= EDGE && p.x + group.w <= screen.w - EDGE && p.y >= low + 10 && p.y + group.h <= floor - EDGE + 1;
  let at = spots.find(fits);
  if (!at) {
    // No room left beside a tall thing: the card lies over its foot.
    at = { x: midX, y: floor - EDGE - group.h };
    if (!self) trim(at.y - 14);
  }
  const stand = self
    ? { x: thing.x + (thing.w - buddy) / 2, y: y + (thing.h - buddy) / 2 }
    : { x: at.x, y: at.y + group.h - buddy + 6 };
  return {
    top,
    light,
    card: { x: at.x + beside, y: at.y + group.h - card.h },
    buddy: stand,
    side: pointing(stand, buddy, light),
    tail: self ? "right" : "left",
    more: more(),
  };
}

function pointing(stand: Point, size: number, light: Box): Side {
  const dx = light.x + light.w / 2 - (stand.x + size / 2);
  const dy = light.y + light.h / 2 - (stand.y + size / 2);
  // A wide thing straight above is above, however far its middle lies to one side.
  const over = stand.x + size / 2 > light.x && stand.x + size / 2 < light.x + light.w;
  if (over || Math.abs(dy) > Math.abs(dx)) return dy < 0 ? "up" : "down";
  return dx < 0 ? "left" : "right";
}
