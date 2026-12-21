# Fox & Fern: Adventures at High Lake

A no-account, phone-first hidden-object game inspired by woodland foraging and High Lake. This directory is independent of the Special Functions book's exploration registry.

## Play

Open the [GitHub Pages game](https://equalsharepress.github.io/special-functions/experimental/fox-and-fern/) or serve this folder as a static site.

- **Forage:** look for six targets among fifteen painted discoveries, with randomized positions and depth-dependent sizes. Each target earns four leaves, and a completed walk earns six bonus leaves. Hints are free. Wildlife and selected delicate plants count as sightings and stay in the scene.
- **Trails:** Mosswood begins open, Berry Meadow opens after two completed walks, Spring Brook Trail after three, Willow Shore after five, and Snowshoe Trail after seven. Trails never cost leaves. Unfinished walks are saved separately and can be resumed. There are 48 journal discoveries, including berries, fungi, flowers, stones, wildlife, and misplaced winter gear.
- **Haven:** the landscape is initially free of built habitats. Purchase seven perspective-scaled habitats once. Fern is a lightly anthropomorphic fox wearing seasonal clothes; the other animals remain naturalistic. Visitors move gently and have seasonal greetings. Geese and goslings visit the shore in warm seasons.
- **Seasons:** tap the season name above the Haven to visit spring, summer, autumn or winter at any time. The same landscape and habitat anchors are used; purchased habitats transform automatically, at no cost. The hammock becomes a reading bench in spring, a golden hammock in autumn, and a snowy resting nook with a blanket and lantern in winter. Gardens and structures have snowy winter art. Turtles, chipmunks and pollinators retire from the winter view. Water glints, falling leaves and gentle snowfall are decorative motion, respecting reduced-motion preferences. Seasons are independent of the selected trail; no need to wait for the calendar.
- **Vegetable garden:** a newly built garden starts with young seedlings, matures after two more completed walks, and rests under snow in winter. Previously built gardens are mature by default when migrating from earlier saves.
- **Explore:** pinch to zoom up to 3.2× and drag to pan. On desktop, Ctrl/Command + scroll or double-click empty scenery; with the scene focused, +/−/0 and arrow keys also work.
- **Journal:** keep track of discoveries and sightings. Expand settings for optional gentle Web Audio chimes (off by default), gesture help and reset. No music, timer, energy cap, advertising or account.

Progress, leaves, journal entries, purchased habitats and active walks use localStorage under the original `fox-and-fern.high-lake.v1` key. Earlier v0.1–0.3 saves migrate automatically, preserving earned progress and completed or partial walks. Haven defaults to summer on migrated saves. Season preference and garden build age are saved. Clearing browser data clears progress; device sync is not implemented.

## Art

Original generated hand-painted landscapes: `woodland.webp`, `berry-meadow.webp`, `spring-trail.webp`, `willow-shore.webp`, `winter-trail.webp`, `haven-pond-summer.webp` and matching seasonal Haven variants `haven-pond-spring.webp`, `haven-pond-autumn.webp`, `haven-pond-winter.webp` (the earlier broad-lake art is retained for historical reference). Sprite atlases: `forage-sprites.webp`, `haven-sprites.webp`, `trail-sprites.webp`, `new-habitats.webp`, `season-discoveries.webp`, `winter-habitats.webp`, `fern-seasons.webp`. The game crops the transparent sheets at runtime and uses procedural Canvas artwork as a fallback. All assets use the same origin; serve over HTTP for best results. No third-party libraries, network APIs, external fonts, or external audio. Artwork is not an identification or consumption guide.

## Testing

Run `node tests/game-logic.cjs` for randomized walks, camera and gesture handlers, scoring, trail unlocks, habitat visibility, wildlife and plant sightings, seasonal transformations, garden growth, journal, sound and save migration with a mock DOM/canvas. Test touch gestures and audio on a physical phone.

Prototype 0.4.1: five painted trails, four freely selectable Haven seasons centered on a more intimate woodland pond inspired by the 12-acre High Lake, seven owned habitats with seasonal variants, clothing for Fern, season-dependent animals, and a 48-entry journal. Visitor movement is deliberately subtle, not fully articulated animation. Potential improvements: more garden interactions, ambient audio, per-season trail variants, and free habitat placement.
