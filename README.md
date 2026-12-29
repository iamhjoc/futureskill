

Uploading question answer.mov…

# SCORM Course Automation Toolkit

> Browser-console utilities for inspecting and interacting with React-based SCORM course players.

[![Status](https://img.shields.io/badge/status-experimental-orange)]()
[![Platform](https://img.shields.io/badge/platform-browser--console-blue)]()
[![Dependencies](https://img.shields.io/badge/dependencies-none-success)]()
Google Drive :- https://drive.google.com/drive/folders/1Q57xGYdWwvZdKUz0IfP1f_sv2jn2lwAp?usp=drive_link

---

## ⚠️ Important Notice

These scripts are provided **for educational and research purposes only**. They interact with course players via internal implementation details (React fiber internals, CSS class names, iframe structure) that are **not stable APIs**.

Before use, confirm that doing so complies with:
      
- The course provider's terms of service
- Any applicable licensing or contractual agreements

**Automating quiz completion or extracting answer keys may violate these policies.** Use at your own risk and responsibility.

---

## Overview

This repository contains standalone browser-console scripts that operate on nested SCORM-based course players. The scripts target two distinct problems:

| Script | Purpose |
|---|---|
| `quiz-answer-key-extractor.js` | Extract quiz questions and correct answers by walking the React fiber tree |
| `course-content-expander.js` | Reveal hidden course content by expanding accordions and activating tabs |

Neither script depends on external libraries. Both run directly in the browser DevTools console.

---

## Architecture

### Iframe Nesting

The course player is embedded three levels deep. Every script begins by resolving the innermost document:

```
document
└── iframe
    └── #scormContentIframe
        └── iframe#content-frame
            └── <course document>   ← target
```

This traversal is centralized in every script:

```javascript
const courseDoc = document
    .querySelector("iframe").contentDocument
    .querySelector("#scormContentIframe").contentDocument
    .querySelector("#content-frame").contentDocument;
```

### React Fiber Discovery (Extractor)

The quiz data is not present as DOM attributes. Instead, it lives inside React's internal state tree, attached to rendered elements as `__reactFiber*` properties. The extractor:

1. Locates the quiz card in the DOM (`[data-test-id="quiz-card"]`).
2. Finds the first element with a `__reactFiber*` key.
3. Walks up `memoizedProps` for up to 30 ancestor levels.
4. Extracts the first ancestor whose `props[0].props.items` is an array.

This yields the raw question/answer objects without requiring any interaction with the rendered quiz.

### Visibility Detection (Expander)

When expanding interactive elements, the script uses `getComputedStyle` plus `getBoundingClientRect` to skip elements that are not user-visible:

```javascript
function isVisible(element) {
    const rect  = element.getBoundingClientRect();
    const style = courseDoc.defaultView.getComputedStyle(element);
    return (
        rect.width > 0 &&
        rect.height > 0 &&
        style.display !== "none" &&
        style.visibility !== "hidden" &&
        style.opacity !== "0"
    );
}
```

This prevents accidental clicks on off-screen or suppressed elements.

---

## Installation

No build step, no `npm install`. Each script is a **single self-contained IIFE** suitable for:

- Pasting directly into DevTools Console
- Wrapping in a bookmarklet
- Loading via `eval(await (await fetch(url)).text())` in a console helper

### Quick start

1. Open the course page in a browser.
2. Open DevTools (`F12` / `Cmd+Opt+I`).
3. Navigate to **Console**.
4. Paste the entire script and press **Enter**.

---

## Scripts

### 1. `quiz-answer-key-extractor.js`

**Purpose:** Recover the question text and correct answer for every question in a quiz.

**Output:**

```javascript
window.answerKey = [
  {
    questionNumber: 1,
    question: "Which of the following ...",
    correctAnswer: "Option B text"
  },
  // ...
];
```

A formatted table is printed via `console.table`, and the full array is persisted on `window.answerKey` for later programmatic use.

**Preconditions:**

- A quiz card matching `[data-test-id="quiz-card"]` must be present in `courseDoc`.
- Each option must expose a `__reactFiber` property (standard for React 16+).
- The ancestor chain must expose `props[0].props.items` within 30 hops.

**Failure modes:**

| Error | Likely cause |
|---|---|
| `Quiz not found` | Quiz is not loaded, or on a different page |
| `Quiz options not found` | Card rendered without option elements yet |
| `React Fiber not found` | Options are not React-rendered |
| `Quiz data not found` | React tree shape changed — depth limit too shallow or prop name differs |

---

### 2. `course-content-expander.js`

**Purpose:** Reveal course material hidden inside accordions and tabbed containers.

**Behavior:**

- Enumerates `button.blocks-accordion__header` and clicks every collapsed instance.
- Enumerates `button.blocks-tabs__header-item` and clicks every inactive instance.
- Skips elements that are not visible.
- Re-queries the DOM on every iteration to survive DOM mutation caused by prior clicks.
- Uses `aria-expanded` / `aria-selected` to avoid re-clicking already-active controls.

**Timing:**

| Step | Delay |
|---|---|
| Scroll into view | 500 ms |
| After click | 1500 ms (`WAIT`) |

Total runtime scales linearly: a page with 30 controls takes ~60 seconds. Adjust `WAIT` if the course transitions faster or slower.

**Preconditions:**

- Controls must match the hardcoded selector list.
- `aria-expanded` / `aria-selected` must be maintained by the course player.

**Failure modes:**

| Symptom | Likely cause |
|---|---|
| Nothing happens | Class names differ from `blocks-*` |
| Stops midway | Index-based iteration broken by DOM reordering |
| Re-clicks an open item | Player does not update `aria-*` state |

---

## Configuration

Both scripts share a small set of tunable constants:

| Constant | Default | Effect |
|---|---|---|
| `WAIT` | `1500` (ms) | Post-click settle time |
| `scrollIntoView` delay | `500` (ms) | Pre-click scroll settle |
| Fiber search depth | `30` | Max ancestor hops in extractor |
| `aria-expanded === "true"` | — | Skip condition for accordions |
| `aria-selected === "true"` | — | Skip condition for tabs |

Set `WAIT` lower only if you observe no race conditions in the player. Set it higher if controls animate.

---

## Usage Examples

### Extract answers, then inspect

```javascript
// 1. Paste quiz-answer-key-extractor.js
// 2. Then:
console.log(window.answerKey[0]);
console.log(
    window.answerKey.map(a => `${a.questionNumber}. ${a.correctAnswer}`).join("\n")
);
```

### Expand everything, then screenshot

```javascript
// 1. Paste course-content-expander.js and wait for "FINISHED"
// 2. All content is now visible; take a page capture
```

### Combine both

```javascript
// 1. Run course-content-expander.js first (reveals quiz if it was inside an accordion)
// 2. Run quiz-answer-key-extractor.js after
```

---

## Technical Deep Dive

### Why React Fiber?

DOM scraping is fragile when content is virtualized, conditionally rendered, or hidden behind animation state. React's fiber tree holds the **source of truth** for props — including correct-answer IDs — even when those items are not currently painted to the DOM. Walking the fiber is more reliable than trying to reverse-engineer the rendered markup.

### Why re-query in every loop?

Clicking an accordion can cause React to unmount, remount, or reorder siblings. A NodeList captured before the loop becomes stale after the first click. Re-querying on each iteration (`currentAccordions[i]`) ensures we address the **live** element at that index — though this still assumes stable ordering. A more robust approach would iterate by **element identity**, not index:

```javascript
for (const button of currentAccordions) {
    if (!document.contains(button)) continue;   // skip stale refs
    // ...
}
```

### Why `getComputedStyle` over `offsetParent`?

`offsetParent` is `null` for `position: fixed` elements and can misreport for transformed ancestors. `getComputedStyle` combined with bounding rect captures the actual visual state — the most reliable "is this clickable" check in modern browsers.

---

## Known Limitations

1. **Selector fragility.** Both scripts hardcode class names and test IDs. A course player update can silently break them.
2. **React internals.** Fiber key naming (`__reactFiber` vs `__reactFiber$xyz`) depends on the React version. The extractor uses `startsWith("__reactFiber")` to be tolerant, but prop shapes are not contractual.
3. **Single-quiz assumption.** The extractor handles **one** quiz card per run. Multi-quiz pages require iterating over all `[data-test-id="quiz-card"]` matches.
4. **No completion logic.** `course-content-expander.js` is **not** a course completer. It reveals content; it does not submit, advance, or mark lessons complete.
5. **No persistence.** Results live on `window` only — reload loses everything. Use `copy(window.answerKey)` in console to export as JSON.

---

## Troubleshooting

**"Quiz not found" despite the quiz being on screen**
→ Confirm the iframe chain resolved correctly: `console.log(courseDoc.location.href)`. If it throws on `.contentDocument`, the cross-origin policy is blocking access.

**Fiber walk returns `null` after 30 hops**
→ Increase the depth limit in the `for` loop. Some component trees wrap quiz state deeply.

**Answers show `"NOT FOUND"`**
→ `question.correct` did not match any `answer.id`. Inspect the raw objects: `console.dir(quizItems[0])` to compare.

**Expander clicks nothing**
→ The player likely changed its class names. Inspect an accordion button and update the selector.

**Console floods with "Skipping hidden..."**
→ Expected for off-screen accordions; harmless.

---

## Contributing

These scripts are intentionally small and dependency-free. If you extend them:

1. Keep each script standalone (no imports, no build step).
2. Preserve the single-IIFE structure.
3. Document new selector assumptions in the script header.
4. Prefer **feature detection** over hardcoded `WAIT` sleeps where possible.

---

## License

Provided as-is, without warranty. See the [Important Notice](#️-important-notice) above regarding permitted use.
