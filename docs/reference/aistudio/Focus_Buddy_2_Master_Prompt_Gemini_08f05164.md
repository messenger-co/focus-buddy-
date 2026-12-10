# BUDDY 2.0 — INTELLIGENT ANIMATED FOCUS COACH

Act as a principal software engineer, character animator, game developer and UI/UX specialist.

Transform existing Buddy into an expressive, intelligent assistant inspired by Clippy, Animal Crossing and Undertale. Its main purpose is helping students manage digital distractions and improve independent learning.

Read actual repository before editing. Preserve original Buddy, accessories, skins, themes, games, routes, research features and saved progress. DO NOT rebuild the website.

## 1. CHARACTER ANIMATION — MAXIMUM PRIORITY

Buddy must feel alive through expressive cartoon animation, not like a static chatbot widget.

Animate body, eyes, pupils, eyebrows, eyelids, mouth, limbs and accessories independently.

Create distinct animations:
- Flying into screen, landing and flying away.
- Idle breathing, blinking and looking around.
- Curious head tilting.
- Waving and pointing toward relevant interface elements.
- Thinking and reading.
- Talking with dialogue blips.
- Confused head scratching.
- Surprised freezing.
- Nervous trembling with closed, squiggly mouth.
- Embarrassed hiding.
- Happy bouncing.
- Sleeping and resting.
- Peeking from screen edges.
- Reaching behind itself and pulling out objects.

Use anticipation, squash and stretch, overshoot, follow-through, secondary motion and expressive timing.

Use existing Motion library where practical. Build a proper animation state machine. Prevent conflicting animations, abrupt transitions and stuck states.

Preserve compatibility with existing skins and accessories. No simple emoji swapping.

## 2. CLIPPY-STYLE INTERFACE

Make Buddy a floating assistant across appropriate website pages.

- Draggable character with viewport boundaries.
- Animated speech bubbles with auto-fitting text.
- Compact message input.
- Contextual action buttons.
- Minimize, dismiss, mute and disable controls.
- Remember position and preferences.
- Prevent bubbles from covering essential buttons.
- Responsive desktop and mobile layouts.
- Smooth entrance and exit animations.

Buddy should be expressive but unobtrusive. Never constantly demand attention.

## 3. PAPER-READING ANIMATION

Whenever user sends Buddy a message:

1. Buddy notices message and becomes curious.
2. Reaches behind itself and pulls out folded paper.
3. Unfolds paper naturally.
4. Holds paper while eyes move across it, pretending to read.
5. Eyebrows and facial expressions react subtly.
6. AI request runs simultaneously.
7. When response arrives, Buddy folds or lowers paper.
8. Looks toward user and replies with animated speech bubble and dialogue blips.
9. Returns naturally to idle.

If API response takes longer, loop subtle reading movements. No unnecessary artificial delay.

If request fails, animate brief confusion and provide useful error message.

## 4. ANIMAL CROSSING-STYLE DIALOGUE BLIPS

ABSOLUTELY NO TEXT-TO-SPEECH.

No speech synthesis, TTS models, voice APIs, recorded spoken sentences or external audio services.

Instead, create original, expressive dialogue blips using Web Audio API.

Audio should resemble playful synthetic gibberish synchronized with animated dialogue, inspired by Animal Crossing and Undertale. Do not copy copyrighted game audio.

Requirements:
- Reveal dialogue character by character.
- Generate short melodic syllable-like sounds.
- Vary pitch, duration, waveform and rhythm based on text and expression.
- Use vowel-like formant filtering for softer, more characterful sounds instead of harsh notification beeps.
- Synchronize mouth movements with dialogue timing.
- Skip whitespace and pause naturally at punctuation.
- Support Vietnamese Unicode characters correctly.
- Prevent overlapping sounds and excessive volume.

Expression-specific audio:
- Normal: soft, friendly melodic blips.
- Happy: brighter, higher-pitched blips.
- Confused: irregular rising and falling pitch.
- Nervous: short, trembling blips.
- Scared: hesitant sounds with closed squiggly mouth.
- Embarrassed: quieter, descending sounds.
- Thinking and reading: silent, except optional subtle paper sound effects.
- Sleeping: silent.

Add volume, mute, dialogue speed and instant-text controls. Clicking dialogue reveals full text immediately.

Audio must stop when dismissed, minimized or entering focus mode.

Use one reusable AudioContext, initialized after user interaction. Clean up audio nodes properly.

All audio generated locally. Zero API calls. Zero TTS dependencies. Minimal performance cost.

## 5. CONTEXT-AWARE INTELLIGENCE

Buddy should understand meaningful activity inside Focus Buddy using transparent, opt-in local events.

Recognize:
- Current page and learning activity.
- Task progress and completion.
- Focus sessions and breaks.
- Frequent switching between sections.
- Previous study sessions.
- Voluntary Popcorn Brain self-assessments.
- Relevant digital journal summaries.

Use these signals to provide helpful contextual advice.

Example:
- Frequent navigation: suggest finishing one task first.
- Task completed: acknowledge achievement and encourage reflection.
- Study session interrupted: suggest a manageable next step.
- Golden Focus preparation: remind student to prepare paper and turn off notifications.

Never treat navigation or inactivity as proof of distraction.

Never monitor other websites, keystrokes, clipboard, camera, microphone or private messages.

Provide transparent consent, pause, disable and clear-history controls.

## 6. AI MODEL AND QUOTA OPTIMIZATION

Use Groq `openai/gpt-oss-20b` for Buddy coaching.

Preserve `openai/gpt-oss-120b` for main chatbot.

Local rules handle ordinary reactions. AI handles meaningful contextual advice and direct user questions.

Buddy responses:
- One short sentence by default.
- Maximum two sentences.
- Target 10–30 words.
- Natural Vietnamese or English.
- No filler, repeated greetings or unnecessary explanations.
- Redirect complex tutoring questions to main chatbot.

Use compact structured responses containing validated expression, message and optional action.

Keep context minimal. Add strict output budgets, caching, cooldowns, request deduplication, timeout handling and HTTP 429 recovery.

Do not call API on every click or animation.

Use offline rule-based fallback. Preserve moderation and server-side secrets.

## 7. SECRET VIDEO EASTER EGG

Trigger phrase:
"what's media pending approval"

Recognize normalized capitalization, punctuation and spelling variations. Handle locally without consuming AI quota.

Animation sequence:

1. Buddy abruptly freezes.
2. Eyes widen, pupils shrink and eyebrows rise.
3. Mouth becomes a CLOSED, nervous, squiggly wavy line. Mouth NEVER opens during scared reaction.
4. Buddy trembles and nervously looks left and right.
5. Slowly reaches behind itself.
6. Pulls out supplied video `youtube-DKU1-eMDb4s.2b3ca31c.mp4` like a physical object.
7. Video flies toward screen, rotates and expands into dramatic fullscreen overlay.
8. Buddy ducks away in comic embarrassment.
9. After playback, Buddy cautiously peeks back.
10. Looks relieved and returns to idle.

Inspect supplied MP4 before integration. Only include it if appropriate for school students.

During overlay, temporarily block interaction with background while keeping Escape, skip and close controls available.

Restore previous scroll position, keyboard focus, page state and progress after closing.

No automatic repetition. Never trigger during active focus sessions.

Reduced-motion mode uses a simple transition.

## 8. POPCORN BRAIN RESEARCH PURPOSE

Buddy is a tool for supporting self-regulation, not maximizing website engagement.

Read supplied scientific report and preserve its methodology.

Prioritize:
- 20 PHÚT TẬP TRUNG VÀNG.
- Meaningful offline learning.
- Deep reading and sustained attention.
- Healthy digital habits.
- Independent task completion.
- Constructive reflection.

Buddy must remain silent and hidden or completely unobtrusive during active Golden Focus sessions.

Never shame students, diagnose conditions, claim genuine AI emotions or encourage emotional dependency.

No compulsive rewards, constant notifications or engagement traps.

Keep existing entertainment features secondary.

## 9. VISUAL QA — MANDATORY

Do not merely write animation code and assume it looks good.

Launch actual website in browser. Capture screenshots of every major expression and important animation keyframe:

- Flying entrance and landing.
- Idle, curious, thinking and happy expressions.
- Paper extraction, unfolding, reading and folding.
- Dialogue bubbles and talking mouth.
- Scared expression with closed squiggly mouth.
- Nervous trembling.
- Video extraction and fullscreen transition.
- Embarrassed hiding and relieved return.
- Different Buddy skins and accessories.
- Desktop and mobile layouts.

Record animation sequences if supported.

Inspect screenshots for facial expression quality, clipping, layering, accessory positioning, proportions and UI obstruction.

Refine weak animations repeatedly. Test audio synchronization through actual playback.

Animation quality matters more than animation quantity.

## 10. ENGINEERING REQUIREMENTS

Inspect existing repository, Buddy rendering system, Motion components, application state, AI backend and storage before implementation.

Preserve existing website architecture. Make targeted improvements in small, reversible commits.

Test:
- Animation transitions and interruption handling.
- Rapid consecutive messages.
- API errors and rate limits.
- Audio initialization, mute and cancellation.
- Offline behavior.
- Privacy controls.
- Golden Focus suppression.
- Easter egg exit and state restoration.
- Mobile performance.
- Existing functionality and saved progress.

Run regression tests, TypeScript checks and production build.

No unnecessary rewrites. No fake functionality. No placeholders. No exposed secrets. No production changes without approval.

Report actual results. Never claim visual quality without browser inspection.

## 11. MOBILE UI OVERHAUL — HIGH PRIORITY

Audit and improve the entire Focus Buddy mobile experience. Design specifically for phones, not merely shrink desktop layouts.

### Mobile interface

- Responsive header with compact navigation and organized dropdown menus.
- Clean, image-rich editorial layout adapted for narrow screens.
- Large, readable typography and comfortable spacing.
- Touch targets at least 44×44 CSS pixels.
- No horizontal page overflow, clipped content or overlapping buttons.
- Support portrait, landscape and device safe areas.
- Preserve desktop design.

### Mobile Buddy

- Scale Buddy appropriately for phone screens.
- Support smooth touch dragging and snapping to screen edges.
- Prevent Buddy and speech bubbles from covering navigation, inputs or important controls.
- Adapt bubble positioning when the virtual keyboard opens.
- Preserve facial expressions, flying animations, paper-reading sequences and dialogue blips.
- Optimize animations for lower-end phones.
- Absolutely no TTS.

### Mobile features

- AI chat: comfortable typing, existing attachments and keyboard handling.
- Golden Focus: simple, distraction-free full-screen experience.
- Games: properly sized touchscreen controls and responsive rendering.
- Music: compact player controls.
- Research: readable charts, accessible forms and convenient journal entry.
- Settings: organized sections and accessible controls.
- Easter egg: responsive video overlay with reliable close, skip and back controls.

### Performance

- Lazy-load heavy assets and 3D environments.
- Optimize images, animation loops and memory usage.
- Avoid unnecessary re-renders and network requests.
- Preserve offline functionality and saved progress.

## 12. MANDATORY TESTING BEFORE DELIVERY

DO NOT present unfinished, untested or broken code as a completed implementation.

### Baseline and implementation

1. Run baseline tests before editing; record existing failures separately.
2. Implement changes incrementally on a development branch.
3. Launch the actual website in a browser.
4. Test every new feature through real user interactions.
5. Capture and inspect screenshots of every major Buddy expression and animation keyframe listed in Section 9.
6. Record animation sequences if supported. Fix awkward movement, clipping, layering and timing.
7. Test dialogue blips through actual audio playback. Confirm ZERO TTS usage in Buddy.
8. Test paper-reading animation with fast, slow and failed API responses, including cancellation and consecutive messages.
9. Test Easter egg trigger, closed squiggly mouth, video transition, Escape, skip, close and screen restoration. Only test the actual supplied video if it has been reviewed and approved as school-appropriate; otherwise test with a harmless local placeholder in the test environment only.
10. Test offline mode, API failures, HTTP 429, mute, reduced motion and privacy settings.
11. Confirm Buddy never interrupts Golden Focus.
12. Verify all existing pages, games, features and saved progress remain functional.
13. Run TypeScript checks, regression tests and production build.
14. Fix failures and repeat tests until passing.

### Required responsive test matrix

Render and inspect every major page at these viewport sizes (CSS pixels):

| Device class | Viewport |
|---|---|
| Small phone | 320 × 568 |
| Android phone | 360 × 800 |
| iPhone-sized viewport | 390 × 844 |
| Large phone | 430 × 932 |
| Tablet | 768 × 1024 |
| Desktop | 1280 px wide |
| Large desktop | 1920 px wide |

Test Android Chrome and iOS Safari where available. Test touch interactions, scrolling, keyboard opening, orientation changes, audio playback and navigation. Distinguish desktop viewport emulation from actual mobile browser/device tests.

Capture actual before/after screenshots. Fix visual and functional defects before delivery. Use synthetic or non-identifying test data in screenshots and logs; never capture student records, private messages or secrets.

Do not claim mobile compatibility based only on CSS media queries.

### Verification loop and delivery gate

Compilation is NOT proof of functionality. Screenshots are NOT proof of animation quality. Verify actual behavior.

**IMPLEMENT → RUN → OBSERVE → FIX → RETEST.**

Do not stop after writing code. If browser, device or audio testing is unavailable, explicitly report it as unverified. Never fabricate screenshots, test results or successful playback.

Only label the implementation complete after required verification passes. If a required check is blocked, report the incomplete status, actual results and remaining blocker rather than claiming success. Never merge or deploy unverified changes or merge/deploy without user approval.

Report actual results in short caveman format:

- Tests: passed/failed (actual counts).
- TypeScript / build: passed/failed.
- Visual QA / mobile QA: verified/unverified (tested sizes, browsers and screenshot paths).
- Audio QA: verified/unverified; zero Buddy TTS confirmed or unverified.
- Remaining bugs or blockers.

Maximum engineering effort. Minimum talking. Preserve existing architecture, features, research methodology and saved data.

## FINAL DIRECTIVE

Caveman communication. Expert engineering.

Think deeply. Work thoroughly. Speak briefly.

Maximum animation quality. Maximum character expressiveness. Minimum API usage.

No TTS. Dialogue blips only.

Preserve whole website. Lock in.
