# Fox & Fern: Adventures at High Lake

A no-account, phone-first hidden-object game experiment inspired by woodland foraging and High Lake. This directory is independent of the Special Functions book's exploration registry.

## Play

Open the [GitHub Pages game](https://equalsharepress.github.io/special-functions/experimental/fox-and-fern/) or serve this folder as a static site.

- **Forage:** look for six targets among fifteen painted discoveries, with randomized positions and depth-dependent sizes. Each target earns four leaves, and a completed walk earns six bonus leaves. Hints are free. Animals and insects count as sightings and remain in the scene.
- **Trails:** Mosswood Trail starts open; Berry Meadow opens after two walks and Willow Shore after five. Trails never cost leaves. Unfinished walks are saved separately and can be resumed; revisit any completed trail for a new walk. There are 31 journal discoveries, including berries, fungi, wildflowers, stones and wildlife.
- **Haven:** the painted landscape is empty at first. Build the free fox cottage, pollinator garden, nesting nook, wildlife refuge, hammock nook, vegetable garden and quiet turtle shore. Only built habitats and their visitors appear, with perspective-scaled ground-contact positions. Tap them to hear from the woodland neighbors. 
- **Explore:** pinch to zoom up to 3.2× and drag to pan. No zoom overlay obscures the artwork. On desktop, Ctrl/Command + scroll or double-click empty scenery; with the scene focused, +/−/0 and arrow keys also work.
- **Journal:** keep track of discoveries and sightings. Expand game settings for optional gentle Web Audio chimes (off by default), gesture help and reset. There is no music, timer, energy cap, advertising or account.

Progress, leaves, journal entries, purchased buildings and active walks use localStorage under the original `fox-and-fern.high-lake.v1` key. v0.1/v0.2 saves migrate automatically, preserving the previous Mosswood walk and all earned progress. Clearing browser data clears progress; device sync is not implemented.

## Art

Original generated paintings: `woodland.webp`, `berry-meadow.webp`, `willow-shore.webp`, and `haven-v2.webp`. The older `haven.webp` is retained for historical compatibility. Four original transparent sprite atlases (`forage-sprites.webp`, `haven-sprites.webp`, `trail-sprites.webp`, `new-habitats.webp`) are cropped at runtime. Procedural Canvas artwork provides initial/fallback sprites. All assets use the same origin; serve over HTTP for best results. No third-party libraries, network APIs, external fonts, or external audio. Illustrated plants and fungi are not identification or consumption advice.

## Testing

Run `node tests/game-logic.cjs` to test randomized walks, camera math and gesture handlers, scoring, unlocks, habitat and visitor visibility, wildlife sightings, journal, sound settings, legacy saves and per-trail persistence with a mock DOM/canvas. Test actual touch gestures and sound on a physical phone as well.

Prototype 0.3: three painted trails, seven fixed perspective-scaled habitats, eight visitor characters/groups and a 31-entry journal. Future ideas include seasonal trails, gardening activities, habitat decoration, and more natural wildlife behavior.
