# The Daily Meow · experimental v0.1

A mobile-first collection of original daily word puzzles, with Marigold and Winston as editors. No backend, package install, or external runtime dependencies.

## First edition

- **Purrmutations:** two clued words are scrambled using the same permutation. Swap paired columns to solve both. All column pairs are unique, so the optimal swap count is the number of columns minus the number of cycles.
- **Dink:** transform a four-letter starting word into a target, changing exactly one letter to form another valid word. The word graph's breadth-first distances determine par. Vocabulary and frequency data are adapted from Kyle's [Poople+](https://github.com/kylenovak29/poopleplus); a handful of inappropriate words were filtered for this family edition. Hints choose a feasible continuation.
- Undo does not refund moves. A perfect game requires par with no hint or undo. Restart is available before completion.
- 14 dated editions, December 21, 2026 – January 3, 2027. New editions are explicit entries in `puzzles.js`, not a repeating rotation. Dates use the player's local calendar.
- The archive shows released editions; check Test mode to preview future editions. Preview progress is isolated from real statistics.
- Local storage is namespaced to Daily Meow and contains no account or network synchronization.

## Files

`index.html` is the front page and game shell; `style.css` defines the editorial palette, mobile layout and art crops; `app.js` handles game UI and persistence; `engine.js` contains graph and permutation logic; `puzzles.js` contains the date-indexed inventory; `lexicon.js` is the adapted vocabulary; `assets/identity.webp` is the approved poster concept board, compressed for web delivery and displayed as a CSS sprite, preserving the original artwork.

Run `node tools/validate.js` to verify date sequence, unique column pairs, permutation par, Dink endpoints and shortest paths.

This is the first experimental version, deliberately outside the book exploration registry. Remaining work includes more editorially curated puzzles, separate production illustrations, phone playtesting, and additional game mechanics.
