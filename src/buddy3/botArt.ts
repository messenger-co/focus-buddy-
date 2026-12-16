/**
 * Shared art for the Focus Buddy robot, the mascot of the project's campaign
 * posters ("Focus Buddy Bot"): a white helmet with a dark glossy visor, glowing
 * LED eyes and smile, an antenna, ear pods and a lightbulb chest badge. The
 * rigged Buddy (buddy2/AnimatedBuddySvg) and the static Companion both draw it
 * from these values so the two always show the same robot.
 */

/** Eyes, mouth and antenna light on the dark visor. */
export const BOT_LED = "#7EE7F7";
/** Outline, antenna stem and neck collar on the white shell. */
export const BOT_TRIM = "#B4C1CE";
/** Visor gradient, top to bottom. */
export const BOT_VISOR_TOP = "#26385C";
export const BOT_VISOR_BOTTOM = "#0F1A2E";
/** Chest badge background and its lightbulb. */
export const BOT_BADGE = "#1B2A47";
export const BOT_BULB = "#FFD36B";
/** Hands and feet: a slightly darker grey than the shell. */
export const BOT_HAND = "#C4CDD6";
export const BOT_FOOT = "#B5BFC9";

/** Helmet: a soft rounded square over the same area as the animal heads. */
export const BOT_HEAD_PATH =
  "M160 76C214 76 230 92 230 134C230 178 212 194 160 194C108 194 90 178 90 134C90 92 106 76 160 76Z";
/** The glossy face screen inside the helmet. */
export const BOT_VISOR_PATH =
  "M134 100H186C206 100 216 110 216 130V148C216 168 206 178 186 178H134C114 178 104 168 104 148V130C104 110 114 100 134 100Z";
/** Light reflection along the visor's upper-left corner. */
export const BOT_VISOR_GLOSS_PATH = "M116 122Q118 108 134 106";
/** Lightbulb glyph centred on the chest badge at (160, 219). */
export const BOT_BULB_PATH =
  "M160 207.5a7.5 7.5 0 0 0-4.4 13.6c.9.7 1.4 1.6 1.4 2.6V225h6v-1.3c0-1 .5-1.9 1.4-2.6A7.5 7.5 0 0 0 160 207.5Z";
/** The bulb's base line and three small light rays. */
export const BOT_BULB_LINES = "M157 228h6M160 204v-2.4M151.9 207.4l-1.7-1.7M168.1 207.4l1.7-1.7";
