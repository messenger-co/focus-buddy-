/** The home page with the guided look round open (Tour.tsx). A plain address, so any page can link to it. */
export const TOUR_PATH = "/?xem=cach-dung";

export const isTour = (pathname: string, search: string) =>
  pathname === "/" && new URLSearchParams(search).get("xem") === "cach-dung";

/** How long the light takes to go back to the start button and out: App keeps the tour mounted for it. */
export const TOUR_EXIT_MS = 900;
