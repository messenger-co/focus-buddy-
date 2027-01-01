# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Primary: lower-secondary (THCS, grades 6–9) students at THCS Đồng Giao, Tây Sơn and Quang Trung in Ninh Bình. They use the app on phones and computers to run a 20-minute paper study session with devices out of sight, rate themselves on the Popcorn Brain index, and keep a short study journal.

Secondary: teachers and parents who support the campaign, and judges at the provincial science and engineering fair (Social and Behavioural Sciences) who read the project and try the research flow.

## Product Purpose

Focus Buddy is the app of a student research project on "Popcorn Brain" (não bỏng ngô): the habit of attention jumping between notifications, short videos and social media. It brings the project's four solutions into one place, with the Golden 20-minute focus session (20 phút tập trung vàng) as the core intervention, plus the voluntary research record (surveys, Popcorn Brain index, 7-day digital footprint journal).

Success means both: students complete Golden 20-minute sessions and their research records, and judges quickly understand the research and the intervention.

## Positioning

A research instrument and intervention built by and for students of three named schools, with an explainable, rule-based task selector and transparent formulas, rather than a general productivity or gamified focus app.

## Operating Context

- Students work on paper tasks during the 20-minute session; the phone goes face down or out of sight.
- Research participation requires the student's agreement and a signed parental consent form (Phiếu IVd), under Article 4 of Circular 84/2026/TT-BGDĐT.
- Campaign activities run at school (library deep reading, standees, posters, family pledges).
- Deployed as a static site on GitHub Pages; an optional Supabase backend serves accounts, the AI assistant, moderation, the discussion room, the board of login streaks, letters from teachers to their classes, the photos of paper work that students send to their teacher, the picture a class lights together with whole sessions, and the managers' page: who has the site open now, a word to all of them, invitations, and which student is in which class.

## Capabilities and Constraints

- Research data collection is voluntary, minimized and anonymized; research records stay on the device and are not sent to a server.
- Reported results shown in the app come only from the group's own report; nothing may be invented or presented as measured by the website.
- The app is not a medical or diagnostic tool, and never ranks students by results or ability. The one board there is counts days in a row; a student is on it only after typing their full name and class for it, and can leave at any time.
- Vietnamese first, with English available.
- Beta features (timer, games, music, companion, 3D world, theme studio, tutor modes and others) are hidden by default and enabled only in Settings under "BETA FEATURES, NOT FOR DEPLOYMENT", which a student's account does not have.
- Judges and visitors look round without an account, with made-up data (`src/sample/`). That data is labelled on every page, lies in a store of its own in the tab and never mixes with what a real person has saved; its codes are refused by real classes. The introduction shows only the report's own figures, also during a look round.
- AI replies come only from the configured provider; local fallback replies must never be presented as AI-generated. ElevenLabs (through the buddy-voice Edge Function) is the only permitted speech provider; browser speech synthesis is never used.

## Brand Commitments

- Name: Focus Buddy, for the Popcorn Brain Reset campaign of Trường THCS Đồng Giao.
- Campaign names kept as written: Popcorn Brain Reset, Popcorn Brain Detox, Golden 20-minute focus (20 phút tập trung vàng).
- Buddy, the fox companion character, is part of the product.
- Tone: educational and professional, not childish.

## Evidence on Hand

- Campaign photos and posters in `public/assets/campaign/`, catalogued in `src/foundation/campaignMedia.ts`.
- Reported study figures (1,338 students surveyed, 7-week intervention, before/after results) from the group's report, shown on the home and project pages.
- Photos must not show identifiable students' faces; only faced-away student photos are used.
- No testimonials, press coverage or external endorsements exist; do not fabricate them.

## Product Principles

1. Students first: every surface should help a student start and finish a 20-minute paper session. What makes them curious leads there too: the seven hidden doors open with keys that only a whole session earns. The story in seven parts (`src/case/`) works the same way: a part is one session on paper, and only a whole one opens the next. Both end after seven. Buddy is looked after with whole sessions as well (`src/care/`): its bars sink slowly and never below a quarter, it gets sleepy but never ill or cross, and what the next level brings is told beforehand. Nothing on the site feeds without end, rewards at random or scolds for a missed day, because the project argues against exactly that.
2. Honest research: show only reported or locally recorded data, with sources and formulas visible.
3. Privacy by default: ask before collecting, keep data on the device, never expose student identities. The board shows a name only to people with an account, and only when its owner asked for it. Managers, named one by one in the database, see who has the site open and on which page; the foot of every page says so, and the server forgets it ten minutes after somebody has left.
4. Explainable over clever: recommendations state their rules and reasons.
5. Readable to a judge in minutes: the project's purpose, method and results stay easy to find.

## Accessibility & Inclusion

Users are 11–15 years old on school or family phones. Keep Vietnamese text readable at phone sizes, respect reduced motion, and keep keyboard focus visible.
