# Focus Buddy design

The look comes from the campaign's key visual: scattered popcorn kernels (attention pulled apart) gather into one golden thread. Readers are students aged 11 to 15 on phones, and judges who must understand a page in a minute.

## Colour

Tokens live in `src/ui/ui.css`. Colour always means a place, never decoration.

| Token | Use |
| --- | --- |
| `--ground` pale blue `#eef2fc`, `--card` white, `--ink` navy | the page, the cards that stand on it, and text |
| night `#081425` | a place where something is being focused on |
| `--gold` `#ffbf3c` | the 20 minutes, and the one main action on a dark panel |
| detox `#0a7a5b`, trace `#2554d8`, golden `#ffbf3c`, family `#c63d24` | the four solutions |

`data-tone` picks a solution; `data-ground="deep" / "night" / "paper"` paints a panel with it. Give a night panel with edges `data-panel` so that it stays visible in the dark theme. No purple. Main panels are dark or deep; gold is for the one button and the light, never for a whole panel.

Popcorn belongs to the scenes that tell the story of scattered attention: the introduction, the desk at home, the dials, the three houses, and the marks for distractions in a chart. Waiting, writing, pressing and page margins use plain dots and light.

Panels are lit, never flat: `--lit` is the light that is always on and `--lit-2` a second lamp that comes and goes. The page takes a wash of the colour of the place (`--wash`). Check text on a panel against the pixels behind it, with both lamps on.

## Type and shape

Lexend only, sized with `calc(Npx * var(--fs))`, nothing under 13.5px. Panels are 22px round (18px on phones), cards 14px, buttons 12px, smaller controls 10px. Nothing that can be pressed is a pill. Touch targets are at least 44px.

## Parts

Use the kit before writing new CSS: `ui-btn` (`data-kind`, `data-size`), `ui-pills`, `ui-folds` with `Fold`, `ui-rows`, `ui-field`, `ui-input`, `ui-tick`, `Segmented`, `Switch`, `Poster`, `StepThread`. Dialogs are sheets (`src/ui/sheet.css`): from the right on a computer, from below on a phone. Inputs need a `ui-*` class, or older global rules style them. Lists are white cards with a gap, not lines.

The start screen (`src/account/Welcome.tsx`, prefix `wl-`) is the front door: the night scene of the key visual with one sheet of paper on it. The sheet holds the choice between student and teacher, the few fields each needs, and one gold button. Under it a student finds a quieter button as wide, the way in as a guest; a teacher has none. The way to the other form (make an account, sign in) stands on the line of the title, where it is in sight on a low laptop screen too. It fits without scrolling at 1280 by 800, its top stays where it is while the form grows, and the words end above the desk. The kernels gather while something is being sent; then the words leave first and the picture opens onto the page. Every form about an account uses the `ac-` classes of `src/account/account.css`, in the settings too: a hint stands beside its label, a problem under its field.

The board (`src/streak/BoardPage.tsx`, prefix `bx-`) is a dark hall with three lamps: the higher the place, the lower and brighter the lamp. No medals, no podium. A streak of days is a string of small lamps (`WeekLamps`), today at the end. A letter from a teacher (`src/streak/LetterPop.tsx`, prefix `lx-`) comes up as a sealed airmail envelope, opens by itself, and the sheet slides out with the teacher's name at its foot. It waits until no session, game or dialog has the student's attention, and it is always drawn above the whole site.

The teachers' corner (`src/teacher/`, prefix `tc-`) is a desk under a blackboard with one register for every class. The register that is picked lies open below the desk (`ClassRegister.tsx`, prefix `cr-`): a cover in the colour of the class with its name, code and tabs, and one sheet behind the tabs. Everything a teacher does with a class is on that sheet, never on a page of its own; the address keeps the class and the tab. What cannot be undone asks once more in the same place, in a sentence that says what goes along. The code on the wall (`CodeBoard.tsx`) is chalk on the whole screen, readable from the last row.

Photos of work are shown whole, never cropped: tiles as tall as a page (`wg-`, `cr-works`), and one viewer over the whole night-blue screen for students and teachers alike (`src/work/WorkViewer.tsx`, prefix `wv-`), where a press brings the writing closer. A photo says in words whether it has been sent and seen. The answer that comes up after a session lies on ruled paper with a red margin, for that is what the student holds beside it, and appears line after line; the gold button into the gallery keeps to the lower edge of the sheet however long the answer is.

Every mission has a picture of its own (`src/golden/art/`), drawn as flat shapes in the colours of the kit, one object or one small scene, no words and no people. A new mission needs a new picture; `src/golden/TaskArt.tsx` lists them.

The look round with made-up data (`src/sample/`, prefix `xt-`) keeps a night strip over every page: a gold label that the data is made up, whose screen this is, and the way out. On the introduction the label turns green, because its figures are real. The guide is a strip along the foot of a wide screen and a card over the tab bar on a phone, where it shrinks to one line as soon as the visitor scrolls. The pictures of the site in `src/project/InsideSite.tsx` (prefix `ins-`) are screenshots of that look round: take them again after changing one of those pages.

The picture of a class (`src/together/`, prefix `cl-`) is a river town at night with a hundred lights in a fixed order: windows here and there, the lamps of the bridge, lanterns on the water, lanterns in the sky. The last one comes on only when the goal is reached. On the wall of a classroom it shows numbers and lamps, never names.

The story in seven parts (`src/case/`, prefix `vk-`) has a night belfry whose bell swings four times when pressed, seven files in a row, and one open part: words on the left, and on the right a sheet of squared notebook paper with only what the student has to copy. The sheet also stands beside the running clock. A picture never gives away an answer.

Buddy's room (`src/care/`, prefix `ca-`) is drawn twice from one list of things: 1200 by 520 for a wide screen, 620 by 480 for a phone, so that nothing a student has earned is ever cut off. It is day or night as it is outside. A bar is always the same track with one flat fill: coral for food, blue for reading, green for the walk, gold for the whole. Under the floating Buddy it is 8px high and keeps to the part of Buddy that shows. While a turn waits it glows slowly; it never blinks and carries no number.

The discussion room (`src/discussion/`, prefix `tl-`) is a chat as students know it. On the left the rooms: over them a night sky with a tiled roof, how many are there and their faces, then one row a room with its picture, the last words, the time and a gold number for what is new. The common room comes first, then the rooms with talk in them, then the quiet ones. In the middle the open room, as high as the window; on a wide screen who is there, the pins and the rules stand on the right. On a phone the list and the room are two screens, and an open room hides the top bar and the tabs: the arrow leads back to both. The badge of a manager is drawn only when the server says so.

What the site has to say on every page (`src/site/Notices.tsx`, prefix `mg-`) is a night card under the top bar, one thing to answer at a time. During a session only a word to everybody shows, without a sound; an invitation, a new class and loading again wait until it is over. Whatever fills the screen has to let it through (`[data-over]` in `src/focus3/focus.css`). The managers' page (`/#/quan-ly`) opens with one number, the people who are there, and keeps what it did in the words under the button that did it.

The seven doors (`src/doors/`, prefixes `kh-`, `dr-` and `rm-`) are arched, flat and one colour each, the colour of the page that hides the keyhole. A keyhole is brass, 9 to 13 px wide in a 44 px target, sits on something in the picture where no text or button is, and only now and then catches the light. Its place is in `doors.css`; look at it on a phone and on a computer after changing the picture around it.

A number that the site read or counted by itself is shown large and waits for the student to say yes (`src/screentime/MachineMinutes.tsx`, prefix `mm-`); where two readings differ, both are offered.

Two scenes are parts too. The student's own unfinished sentence always lies on Vietnamese squared paper, with the pen where they stopped (`OpenWords` in `src/golden/OpenLine.tsx`): the pen writes the words out again, so leave them as text and never set them in a handwriting font. Nam's evening (`src/feed/NamView.tsx`) is seen through Nam's own eyes: the phone in one hand, the bedroom behind it, eyelids that get heavier. Every clock in it reads one number, `--at`, the minutes of the story.

Every page has its own class prefix. A page's style sheet stays loaded after the page is left, so two pages must never share a class name (`src/ui/styleNames.test.ts` checks it).

## Page pattern

`<div className="ui-page xx" data-tone="…">`, one heading, one dark panel holding the one thing to do, then the rest in folds. One idea per screen, and details wait until they are asked for.

## Motion

Motion shows what changed: kernels gather, a wave carries the student for 90 seconds, a letter folds into its envelope. Ease with `--ease`, or `--spring` for something the student moves or that lands; entrances take about 1s at most. Pieces of a kit page arrive by kind (`src/ui/stage.ts`): headings rise from behind an edge, panels open, posters unroll, and list items land one after another. Between pages the big panel of the old page grows into the big panel of the new one, and the palette changes as a circle of light. Put `data-still` on a scene that runs its own motion. A golden thread under the header shows how far down the page the reader is.

A page also lives while nobody touches it:

- **Pictures take turns** (`src/ui/live.ts`): one to three pictures in sight get `data-live` for a few seconds, so what a mouse plays by hovering also plays for a finger. Give every new picture a `[data-live]` movement that ends where it began.
- **Opening scenes keep going:** the kernels on the introduction gather and scatter, a student cycles past the three houses, light walks the footprints to the sunrise, dust hangs in the lamplight. One main movement for each scene; the rest is weather.
- **Rows go on by themselves** (`src/ui/turns.ts`) while they are on the screen: the four solutions, the steps of the study, the school pictures. They wait under a pointer and stop for good at the first press.
- **The ground moves** (`src/shell/Drift.tsx`): two wide lights in the colour of the page, and a few motes of light sinking in the margins of a wide screen, never behind text.

All of this stops while a session or a game runs (`lively` in `App.tsx`), and a scene out of sight holds still (`data-away`). Move `transform` and `opacity` on HTML; inside an SVG keep to a few parts, because each one costs the main thread.

The site has to run well on a school computer with 8 GB of memory and no graphics card of its own:

- What moves by itself moves by `transform` or `opacity` on a piece of HTML. The parts of a drawing cannot be moved without the main thread, so `useSlowLoops` (`src/foundation/slowClock.ts`) puts their long animations on one clock of 30 pictures a second, together with Buddy and the kernels. A new drawing loop in a script uses `onSlowClock` unless it follows the student's hand.
- No `backdrop-filter`. No `filter`, `mask` or `mix-blend-mode` on a large piece that moves or lies under something that moves: paint a gradient over it instead.
- No `:has()` on `html`, `body` or `.app`. What the frame has to know about the page is written on `.app` as an attribute (`src/foundation/pageSigns.ts`).
- A value that changes in every frame is written on the elements that use it, never on the page or a whole scene. Read the layout first, then write.
- Sections more than a screen away are not drawn (`useSkipFar`), and scenes out of sight stand still (`useRestAway`).

Every animation has a still version for `prefers-reduced-motion` and for `html[data-motion="off" | "minimal"]`. Motion is on by default, also where the computer has its animations switched off: only the site's own setting ("Chuyển động: Ít") makes it stand still, in the style sheets too (`systemMotion.ts`). Never call `useReducedMotion()` of the motion library, which asks the computer; use `useReducedMotionConfig()`. Ask `prefersLessMotion()` in scripts, never `matchMedia`.

## Words

Vietnamese only. The app calls the student "em"; students' own sentences use "mình". A teacher is "thầy cô" and never "em": wrap a sentence that speaks to the reader in `say(...)` (`useSay` in `src/foundation/reader.ts`) wherever a teacher can read it. Pages written for students alone are listed in `FOR_STUDENTS` in `nav.ts` and say so in one line at their head. Plain verbs, no jargon, no blame. Say what is measured and who reported it, and never present a figure as a diagnosis or a rank.

## Never

Eyebrow labels above headings, gradient text, emoji as icons, coloured bars on one side of a box, middle-dot lists, cropped posters, or Buddy covering text.
