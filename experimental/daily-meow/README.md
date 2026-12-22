# The Daily Meow · experimental v0.4

A mobile-first collection of original daily word and logic puzzles, with Marigold and Winston as editors. No backend, package install, or external runtime dependencies.

## The games

- **Purrmutations:** two clued words are scrambled using the same permutation. Swap paired columns to solve both. All column pairs are unique, so the optimal swap count is the number of columns minus the number of cycles.
- **Dink:** transform a four-letter starting word into a target, changing exactly one letter to form another valid word. The word graph's breadth-first distances determine par. Vocabulary and frequency data are adapted from Kyle's [Poople+](https://github.com/kylenovak29/poopleplus); a handful of inappropriate words were filtered for this family edition. Par is the minimum number of shots. Optimal examples prefer familiar intermediate words.
- **The Usual Suspects:** detective notebook with a three-state scratchpad (possible, ruled out, confirmed). Match each suspect to a different object, room and chronological time. Most cases have three suspects; occasional four-suspect cases include both Barb and Gary. Tap a choice to cycle its marks and submit complete deductions; there are no per-clue hints or forced guesses. Constraint enumeration verifies one solution per case.
- **Cat's Cradle:** guide Marigold and Winston to their own beds, using every open square without crossing or sharing trails. Draw or tap adjacent floor tiles; tap a previously drawn trail tile to shorten or select it. Hand-illustrated WebP cats, cushioned beds and obstacles match the poster palette. Obstacles are impassable. Choose solid trails or directional pawprints; the visual choice does not alter the puzzle. Exhaustive path enumeration verifies one solution per board. Boards are 6×6 from December 23 onward, with the published December 22 5×5 board retained.
- Every legal swap or shot counts, including a move back to a previously visited word. Dink’s Reverse shot backtracks along the active route and counts as one shot; no free undo, hints or restart. A perfect game requires par (legacy assisted games retain their original score). Completion advances to the next unsolved daily puzzle, if any.
- 14 dated editions, December 21, 2026 – January 3, 2027. Published editions 001–002 remain stable; subsequent editions use more cryptic clues, longer paired words, and Par 4–7 Dink ladders. New editions are explicit entries in `puzzles.js`, not a repeating rotation. The two logic games are available December 22 – January 3 (13 editions); December 21 retains its original two puzzles. Prior word-game progress and mystery selections are preserved; only unreleased smaller floor plans were replaced, so incompatible preview trails reset. Dates use the player's local calendar.
- The archive shows released editions; check Test mode to preview future editions. Preview progress is isolated from real statistics.
- Local storage is namespaced to Daily Meow and contains no account or network synchronization.

## Files

`index.html` is the front page and game shell; `style.css` defines the editorial palette, mobile layout and art crops; `app.js` handles game UI and persistence; `engine.js` contains graph and permutation logic; `puzzles.js` contains the date-indexed inventory; `lexicon.js` is the adapted vocabulary; `assets/identity.webp` is the approved poster concept board, compressed for web delivery and displayed as a CSS sprite, preserving the original artwork.

`logic.js` contains independent mystery and spatial validators, solution enumeration, and trail editing; `logic-puzzles.js` is the curated, date-indexed logic inventory. `assets/logic-posters.webp` contains the companion screen-print-inspired artwork; individual transparent `assets/pieces-*.webp` sprites provide the illustrated game tokens. `tools/upgrade-cradle.js` can generate uniquely solvable larger floor plans for unreleased dates. `tools/generate-logic.js` reproduces the initial raw prototypes for editorial review; it is not a live generator and must not overwrite released puzzles.

Run `node tools/validate.js` to verify date sequence, unique column pairs, permutation par, Dink endpoints and shortest paths, unique solutions to each mystery and floor plan, and legal trail edits. Run `node tools/analyze-dink.js` to count distinct unordered endpoint pairs by par and optional popularity threshold.

This remains an experimental gift project, deliberately outside the book exploration registry. Remaining work includes physical-phone playtesting, difficulty calibration, and extending the four-game calendar.
