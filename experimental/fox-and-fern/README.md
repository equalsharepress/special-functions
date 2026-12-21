# Fox & Fern: Adventures at High Lake

A no-account hidden-object game experiment inspired by woodland foraging and the High Lake community. This directory is independent of the Special Functions book's exploration registry.

## Play

Open the [GitHub Pages game](https://equalsharepress.github.io/special-functions/experimental/fox-and-fern/) or serve this folder as a static site. The painted sprite sheets are loaded from the same origin; serving via HTTP instead of opening file:// is recommended.

- **Forage:** find six targets from fifteen painted woodland treasures. Each visit randomizes target selection and plausible locations, with depth-dependent sizes. Each found target earns four leaves; finishing a basket earns six more. Hints are free.
- **Haven:** the painted meadow is empty initially. Build the free fox cottage explicitly, then spend leaves on the pollinator garden, bird nesting nook and wildlife refuge. Only built habitats appear on the landscape. Their ground-level anchor and size reflect their depth in the painting; associated animal visitors appear when they are built. Tap a resident or habitat for a greeting.
- **Explore:** pinch or tap the + / − controls to zoom up to 3.2×, then drag the landscape to pan. The magnification button returns to the full view. On desktop, Ctrl/Command + mouse wheel also zooms under the pointer.
- **Journal:** discoveries fill a journal. There is no timer, energy cap, advertising, or account.

Progress and the active search are stored in localStorage under `fox-and-fern.high-lake.v1` (unchanged from v0.1); purchased buildings, journal entries, and leaves carry over. The cottage, which was a default decoration in v0.1, is now explicitly free to build. Clearing browser data clears progress; device sync is not implemented. Reset is in the journal.

## Art

`woodland.webp` is the original forest painting; `haven-v2.webp` is the new deeper landscape; `forage-sprites.webp` and `haven-sprites.webp` are original AI-generated transparent painted sprite atlases. Their cells are cropped at runtime. Procedural Canvas artwork provides initial/fallback sprites and the basket and journal symbols. `haven.webp` is retained from v0.1 for historical compatibility. No third-party libraries, network APIs or external fonts. Plants and fungi are stylized game objects, not identification or consumption advice.

## Testing

Run `node tests/game-logic.cjs` to test the randomized trails, camera mathematics and gesture handlers, scoring, habitat/visitor visibility, journal and persistence with a mock DOM/canvas. Test on a physical phone as well to evaluate the actual touch gestures.

Prototype 0.2 scope: one forest scene, four fixed but perspective-scaled habitat locations, five visitor characters/groups, and a collection journal. Planned improvements may include seasonal scenes, more wildlife and freely placed buildings.
