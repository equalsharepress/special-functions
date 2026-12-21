# Fox & Fern: Adventures at High Lake

A private-progress, no-account hidden-object game experiment inspired by woodland foraging and the High Lake community. This directory is independent of the Special Functions book's exploration registry.

## Play

Open `index.html` alongside `woodland.webp` and `haven.webp`, or serve this folder as a static site. On GitHub Pages the game lives at `/special-functions/experimental/fox-and-fern/`.

- Find six illustrated objects drawn from a set of fifteen in the woodland painting. Their positions and your target list are randomized on every new walk.
- Each target earns four leaves; filling a basket earns six more. Spend leaves on the pollinator garden, bird nesting nook and wildlife refuge.
- Discoveries fill a journal. Hints are free; no timer, energy cap, advertisements or account.
- Progress and the current search are stored in localStorage under `fox-and-fern.high-lake.v1`. Clearing browser data clears progress; browser/device sync is not implemented. Reset is in the journal.

The two original background paintings are AI-generated; the interactive sprites are original procedural Canvas artwork. No third-party libraries, network APIs or external fonts. Plants and fungi are stylized game objects, not identification or consumption advice.

Prototype scope: one woods scene, three fixed-position upgrades, and a collection journal. Planned improvements may include more varied scenes, seasonal art, wildlife visitors and freely placed buildings.
