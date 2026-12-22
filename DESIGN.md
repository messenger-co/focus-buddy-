# Focus Buddy design

The look comes from the campaign's key visual: scattered popcorn kernels (attention pulled apart) gather into one golden thread. Readers are students aged 11 to 15 on phones, and judges who must understand a page in a minute.

## Colour

Tokens live in `src/ui/ui.css`. Colour always means a place, never decoration.

| Token | Use |
| --- | --- |
| `--ground` white, `--ink` navy | pages and text |
| night `#081425` | a place where something is being focused on |
| `--gold` `#ffbf3c` | the 20 minutes, and the one main action on a dark panel |
| detox `#0a7a5b`, trace `#2554d8`, golden `#ffbf3c`, family `#c63d24` | the four solutions |

`data-tone` picks a solution; `data-ground="deep" / "night" / "gold" / "paper"` paints a panel with it. Give a night panel with edges `data-panel` so that it stays visible in the dark theme. No purple.

## Type and shape

Lexend only, sized with `calc(Npx * var(--fs))`, nothing under 13.5px. Panels are 36px round (30px on phones), cards 20px, controls 14px, and a pill can always be pressed. Touch targets are at least 44px.

## Parts

Use the kit before writing new CSS: `ui-btn` (`data-kind`, `data-size`), `ui-pills`, `ui-folds` with `Fold`, `ui-rows`, `ui-field`, `ui-input`, `ui-tick`, `Segmented`, `Switch`, `Poster`, `StepThread`. Dialogs are sheets (`src/ui/sheet.css`): from the right on a computer, from below on a phone. Inputs need a `ui-*` class, or older global rules style them.

## Page pattern

`<div className="ui-page xx" data-tone="…">`, one heading, one dark panel holding the one thing to do, then the rest in folds. One idea per screen, and details wait until they are asked for.

## Motion

Motion shows what changed: kernels gather, a wave carries the student for 90 seconds, a letter folds into its envelope. Ease with `--ease`; entrances take about 0.5s and move at most 16px. Every animation has a still version for `prefers-reduced-motion` and for `html[data-motion="off" | "minimal"]`.

## Words

Vietnamese only. The app calls the student "em"; students' own sentences use "mình". Plain verbs, no jargon, no blame. Say what is measured and who reported it, and never present a figure as a diagnosis or a rank.

## Never

Eyebrow labels above headings, gradient text, emoji as icons, coloured bars on one side of a box, middle-dot lists, cropped posters, or Buddy covering text.
