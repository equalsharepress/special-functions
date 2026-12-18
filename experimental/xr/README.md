# Experimental mathematics lab — v0.4

This is a deliberately isolated, controller-first WebXR sandbox for compatible WebXR devices (author testing on Meta Quest 3 and planned Quest 2). It is **not** a release of the book explorations. No entries are added to the publication registry; the mobile HTML, index, QR aliases and existing assets are unchanged.

## Start here

Open [the XR lab index](./index.html) through an HTTPS web server (e.g., GitHub Pages). No build step, native application, or developer mode is needed to open the hosted pages. The WebXR session button uses runtime feature detection. The pages also have a desktop/mobile browser preview, with normal HTML controls and orbit gestures.

- [WebXR test scene](./webxr-demo.html): simple cube and rings, trigger-based color change, tracked pointers, single- and dual-controller manipulation, world-space controls, session lifecycle.
- [Gamma landscape](./gamma-landscape.html): Euler/Hadamard, phase/stone, adaptive terrain, stationary miniature overview and surface-point travel. Terrain experiment v0.1.
- [Spherical harmonics](./spherical-harmonics.html): real and complex harmonics, n=0..12, -n ≤ m ≤ n, phase or sign color, unit-sphere/radial morph. The object is stationary until manipulated.

## Quest 3 first-pass checklist

1. Open the test scene in Quest Browser. Verify the **Enter VR** button appears and opens an immersive session.
2. Look around and lean slightly. The world should stay stable; no artificial locomotion is implemented. Verify the panel is readable from seated and standing heights.
3. Point either controller at the cube and pull the trigger. Verify the color and counter change. Point at the panel's Change color and Reset pose buttons and select them.
4. With Move selected, point at the cube and squeeze grip, then sweep the pointing ray or move the hand. Nearby grabs follow hand translation. Confirm the object moves in the expected direction without rotating. Select Turn to rotate it in place using wrist orientation. With both grips held, spread hands to scale, rotate the line between the hands to turn, and move the midpoint to translate. Release one grip without a jump; release both and reset. The grab target is intentionally a bounding sphere to accommodate narrow or separated lobes.
5. Select × in the top right to minimize the menu into a circle; select the circular menu glyph to reopen it. Choose Exit to browser and confirm the existing browser page returns with the parameters intact; use the back link to the XR lab index. Re-enter VR to check session reset.
6. Repeat the controls in Spherical harmonics. Check n,m bounds, real/complex selection, sphere/radial endpoints and intermediate morphs, reset pose, comfortable scale, and smooth head tracking. Report frame stutter, clipping, legibility, orientation, control conflicts, or anything uncomfortable.

Use a clear physical space, or remain seated. Do not walk beyond the headset boundary. No hand tracking, teleportation, passthrough, anchors or mixed-reality sessions are implemented in v0.3. Those are future experiments.

## Mathematical provenance

The source is [explorations/spherical-harmonics-explorer.html at commit 21f7ff58](https://github.com/equalsharepress/special-functions/blob/21f7ff58b4f3d21dfe4c28070785edc774786105/explorations/spherical-harmonics-explorer.html), blob SHA `669a89fcd67c2f2c327e11f7ca2ba2b7a7445eca`.

The associated Legendre recurrence, Condon–Shortley convention, normalization, negative-order complex convention, seam-normal averaging, and phase/sign color scheme are retained in `harmonics-model.js`. This is a snapshot-derived implementation, not an import from the mobile page. The mathematical coordinate frame remains z-up; the XR adapter rotates it to y-up. The v0.3 default High mesh restores the original 160 × 256 angular subdivisions (81,920 nominal triangles); Standard retains the v0.1–0.2 mesh of 120 × 192 (46,080 nominal triangles). Its amplitude normalization uses the sampled maximum, as in the original. Both meshes use the same mathematical model and preserve pose during switching.

New continuous geometric morph: r = (1-t) + t |Y| / max|Y|, t in [0,1]. Real sign and complex phase coloring are preserved throughout. The display scale transform is independent of this mathematical morph. The two endpoints reproduce the original representations, subject to sampling resolution. The radial graph can be degenerate at nodal points, as in the original.

## Development structure

- `xr-lab.js`: shared experimental scene initialization, VR capability/session lifecycle, floor-relative placement, spatial canvas panel, tracked ray selection, grab state, and animation loop. Used only by these two XR pages.
- `grab-transforms.js`: separately testable poses for one- and two-handed manipulation. Uses standard WebXR input events rather than Quest-specific button assignments.
- `sky-texture.js`: deterministic, layered cloud-sky texture derived from the mobile explorer's procedural background, generated only when selected.
- `harmonics-model.js`: reusable mathematical mesh generation independent of UI and camera.
- `demo.js`, `spherical.js`: page-specific controls and state.
- `lab.css`: ordinary browser UI; immersive UI is rendered into the scene.
- `math-smoke.mjs`: optional Node smoke tests for recurrence, normalization, finite sampled geometry, index count, radius bounds, and parameter validation.
- `interaction-smoke.mjs`: optional Node checks for pose transforms, grab rebasing, visibility/menu hit boxes and callbacks (mock canvas, not an XR session).

All runtime dependencies are pinned to Three.js 0.186.1 from jsDelivr, matching the original harmonic page. The prototype requires internet access to load this dependency. There is no dependency on an existing mobile HTML file at runtime. Keep future changes under this directory until demonstrated reuse justifies extracting modules shared with the mobile collection. Use small commits/PRs to record experimental decisions and results.

For optional numerical testing with a recent Node.js (22+), install Three.js 0.186.1 in the checkout without modifying tracked files (e.g., `npm install --no-save --no-package-lock three@0.186.1`), then run `node experimental/xr/math-smoke.mjs` and `node experimental/xr/interaction-smoke.mjs`. Do not commit node_modules. The pages themselves need no npm installation.

## Initial validation

- JS module syntax checks and 60 geometry cases passed against the pinned Three.js version.
- 2026-12-17 — GitHub Pages deployment confirmed. Both live browser previews loaded and rendered successfully in Chrome. Checked cube color change/counter, harmonic degree selection, complex/real switching, and sphere/radial endpoints visually. Unsupported desktop immersive VR is correctly disabled.
- 2026-12-17 — Author's physical Quest 3 test of v0.1: both scenes worked; motion smooth, menu controls effective, test scene intuitive. Controller manipulation less intuitive than phone gestures, especially ambiguity between translating and turning; menu text slightly blurry; menu should collapse; system menu exit returned to headset home; minor non-distracting triangulation. 
- First-pass interaction design intentionally prioritizes VR stability, controller input, and learning rather than production quality, hand tracking, or AR.

## v0.2 — response to first headset feedback

- Spatial panels now use a 2048 × 2048 texture (1024 logical coordinates, 2× rasterization), anisotropic filtering where available, and lighter fixed foveation (0.1 rather than 0.5). These are experiments in improving legibility; actual sharpness and headset performance need retesting. No increase in framebuffer scale or harmonic mesh resolution for now.
- Shared top-right × collapses the panel to a world-space circular menu glyph; trigger selects it to reopen. The spatial menu is intentionally rendered in front of overlapping sculpture geometry and prioritized by pointer selection, so controls remain usable when objects overlap.
- Exit to browser ends the immersive session through `XRSession.end()`; the existing page and harmonic parameters persist. The ordinary back link leads to the lab index.
- One-grip Move mode (default) preserves object orientation. Remote grabs follow the pointing ray at a fixed depth, retaining the initial offset; near grabs follow grip position. Turn mode rotates about the object center without translation. Two grips rotate and scale about the center; only movement of their midpoint translates the center. Grips are re-baselined when modes or the number of controllers change. These semantics apply to both scenes.
- Keep the WebXR test scene as the diagnostic sandbox and optional hands-on tutorial. The harmonic page links to it instead of duplicating detailed instructions. No Quest-specific button combinations, changes to mobile files, or registry additions.
- At v0.2 release, physical headset validation was still pending; the XR mesh was left unchanged.

- v0.2 software checks: JavaScript syntax, 60 harmonic geometry cases, and interaction smoke tests for independent Move/Turn, centered dual transforms, re-baselining, 2× canvas dimensions, menu hit mapping, collapse/reopen, and exit callback passed with Three.js 0.186.1. These tests do not emulate a physical XR session.

- 2026-12-17 — Live GitHub Pages v0.2 verified in Chrome: both scenes initialized and rendered; cube color change/counter and harmonic degree/basis changes responded. Desktop preview correctly reports no immersive device. Physical v0.2 testing followed (below).

## v0.3 — rendering and environment comparisons

Author's physical Quest 3 feedback on v0.2: Move/Turn toggle helpful, translation now intuitive, two-handed scaling worked well. Often uses only one controller, so retain the mode-switch design for now; separate hands for translation/rotation may be a future experiment. Collapse and graceful exit worked, and text improved, though not as sharp as the headset's own UI. Slight apparent transparency of the panel background is undesirable in VR. Author has a Quest 2 available for comparison.

- Enforce an opaque canvas and no material blending; draw the panel after translucent grid/controller rays. Earlier background transparency may have been overlapping transparent geometry rather than texture alpha. Confirm the visual result on hardware. Retain the v0.2 text and interaction settings.
- Restore High harmonic mesh resolution (160 × 256, 81,920 nominal triangles). Use Options → Standard (120 × 192, 46,080) to compare performance and surface quality with the previous release. No mathematical or object manipulation changes. Controller grip marker spheres now use 32 × 24 subdivisions rather than 12 × 8.
- Shared Options page in both immersive menus (Back returns to the primary controls; × and Exit remain accessible). Ground On/Off hides both plane and grid; Sky Plain/Clouds is independent. Defaults are Ground On and Sky Plain, to retain the existing scene.
- Clouds uses a fixed seeded, three-scale stochastic slate texture on an inward-facing sphere. Its center follows viewer translation but its orientation stays fixed in world coordinates, so it supplies low-contrast angular cues rather than a head-locked background. It is generated only once when selected. No changing weather, animations, or device-specific optimization.
- Desktop preview exposes the same options. The WebXR test scene remains the shared controls tutorial and environment diagnostic; no mobile or registry changes.

### Quest 2 / Quest 3 comparison

Use the same harmonic parameters, scale and morph in both quality settings on both devices (try n=3, m=2 and n=12, m=6; compare sphere and radial). Compare visible triangulation, perceived smoothness during head motion and manipulation, and response when changing n or m. Then try all four combinations of Ground On/Off and Sky Plain/Clouds, noting orientation, depth cues and whether the sky helps or distracts. Check controller marker smoothness, whether the panel is completely opaque even when objects or the grid overlap, and whether the Options → Back, minimize/reopen and Exit interactions remain reliable. Record perceived comfort and performance; these are qualitative tests, not automatic frame-rate benchmarks. Physical v0.3 testing is pending.

- Developer checks: module syntax, harmonic geometry checks at both mesh resolutions, and interaction smoke tests covering opaque panel configuration, options navigation and deterministic sky texture, in addition to the existing transforms and exit checks.

- 2026-12-17 — GitHub Pages v0.3 verified in Chrome: both live pages initialized; ground/grid and cloud sky independently toggled; Standard/High harmonic mesh changes preserved parameters and pose; demo color/counter responded. Immersive sessions unavailable on this desktop, so menu appearance and performance remain pending physical Quest 2/3 tests.

## v0.4 — Gamma landscape experiment v0.1

Author's v0.3 physical-headset feedback: revised menus and environments work well; cloudy sky without the ground is a favorite, giving orientation and a comforting background while focusing on the sculpture. The browser preview works well on a laptop. Spherical harmonics is now sufficiently mature for the experimental purpose; freeze its current feature set rather than overoptimizing. The continuous intermediate radial surfaces are a visualization interpolation, not a new family of eigenfunctions. All future XR experiments should support an ordinary browser preview.

### Source and mathematical fidelity

Source: [mobile Gamma landscape](https://github.com/equalsharepress/special-functions/blob/e351e47f0fd2b33eb3d3f2c2ebc5e820abcbafad/explorations/gamma-landscape.html), blob `fbd89c87de1674f2166a5b9468a78b0d0984e326`. The original HTML remains unchanged. The isolated gamma-model.js is snapshot-derived: reflection/Lanczos evaluation of Euler Gamma, Hadamard's entire interpolation via the digamma expression and recurrence, the original rectangular domain, uncompressed magnitude height, adaptive radial patches around the nine Euler poles, continuous cyclic phase shader, matte stone shading, fade from height 15 to 25, and magnitude/phase contours derived from the rendered triangles. Explicit exact-pole evaluation returns infinity/undefined phase; the reciprocal Gamma at poles is zero. Hadamard's high wings fade for visualization; they are not poles. Contours are retained but off by default to provide an isolated baseline for performance comparisons; generate them on demand.

### Interaction design

- The desktop preview opens in a conventional orbitable overview (drag, scroll/pinch, click to inspect). Start on surface uses the source's start coordinates and look direction; drag to look around. Click a visible point to inspect its exact function value, then Go to point to switch to its surface viewpoint.
- In XR, Overview is a miniature at 0.105 meters per mathematical unit. Start on surface uses the source start coordinates with equal horizontal and vertical scale, one meter per unit; the selected point is placed at the tracked physical floor beneath the viewer. The headset's natural tracking controls looking and small positional movements. No artificial continuous movement, rolling camera, or automatic terrain-following.
- Trigger on the visible landscape selects a point (raycasting only on explicit selection, not every frame). Mathematical evaluation reports the complex input/output, magnitude and phase. Go to point performs a discrete relocation of the terrain relative to the viewer; the orientation remains fixed. Height >15, nonfinite and boundary points cannot be travel targets. Relocation is not physical navigation or collision detection; stay seated or stationary. Steep surfaces may intersect the viewer if they physically move around.
- Grip on either controller summons the same shared SpatialPanel to the current viewing direction and expands it; × minimizes, Exit to browser ends the session. No two-handed manipulation is necessary, and no device-specific button combinations are introduced.
- The spatial panel and sky texture reuse existing XR modules. The terrain-specific adapter and viewpoint transformation are separate (`gamma.js`, `gamma-navigation.js`), rather than modifying sculpture manipulation or the established spherical harmonics runtime. Clouds and the coordinate reference plane default to On; either can be changed independently. No new publication registry entries or changes to existing mobile explorations.

### Performance comparison

| Surface | Standard mesh triangles | High mesh triangles |
|---|---:|---:|
| Euler | 80,756 | 279,946 |
| Hadamard | 49,238 | 195,218 |

High restores the mobile source's 348 × 278 regular grid, 80 pole azimuth subdivisions and 16/46 outer/inner rings. Standard uses 174 × 139, 48 and 10/28 respectively. Actual counts include clipping and the adaptive pole patches. Only the current terrain is held in memory, and previous geometry/materials are disposed when switching. Building a new mesh or the first instance of a contour layer is synchronous after a short loading indication, so a brief hitch is possible; compare on actual devices before considering workers or precomputation. Select diagnostic On to compare mesh triangle and contour segment counts, measured animation callback rate (not GPU time or a guaranteed refresh-rate measurement), and mesh construction duration. No automatic headset-specific settings, and no standalone performance claims.

### Headset test checklist

1. Enter Overview and inspect the miniature. Select a lower, visually accessible point and verify coordinate/value readout and white marker; Go to point should put that point under the viewer without automatic motion. Try Start on surface and Overview several times. Stay stationary/seated; no real-world walking is required.
2. Turn away from the menu, squeeze either grip to summon it, collapse/reopen, and exit gracefully. Check menu visibility against a tall pole.
3. Toggle phase/stone and Euler/Hadamard. Compare the pole fade to the entire-function wings; ensure high and boundary travel selections remain disabled. Try both contour layers, plane/sky combinations, and inspect different parts of the terrain.
4. Compare Standard and High on Quest 3 and Quest 2, with contours off then on. Record visible seams/triangulation, perceived smoothness, diagnostic callback rate, first-switch hitch and whether the one-meter landscape feels appropriately scaled. Compare the tabletop and full-scale views. Check that travel and exit remain comfortable.
5. Compare with the desktop browser preview. The numerical tests and published preview are not substitutes for real XR testing.

`node experimental/xr/gamma-smoke.mjs` checks integer values, conjugation, Euler recurrence and simple pole residue magnitude, exact singularities, mesh attributes/indices, alpha, contours, disposal and the mathematical mapping of tracked viewer pose to miniature and surface viewpoints. Both original spherical harmonic/interaction regression suites also still pass.

- 2026-12-17 — Live desktop browser validated both functions, point inspection and Go to point, overview/surface transition, phase/stone, contours, High/Standard meshes, diagnostic readout, and plane/sky toggles. v0.1.1 widens the desktop overview framing and uses scientific notation for small nonzero function values. Physical XR checks remain pending; callback rate observed in the remote desktop browser is not representative of headset performance.

### Gamma v0.2 — headset feedback and navigation experiments

Author's Quest 3 and Quest 2 hardware test of v0.1.1 (2026-12-17): both Standard and High rendered exceptionally well, including instantaneous-feeling travel and terrain navigation after construction. On Quest 2, initial function switches took approximately two seconds. Full scale felt like standing on the real mathematical surface; walking around poles or looking from high points was immersive, although constrained physical space made teleportation especially useful. Grip-to-summon was essential but initially undiscovered; the author prefers a direct double-activation travel gesture analogous to the mobile exploration. Seated navigation and relative size are new experimental priorities.

- High is now the page default; Standard remains selectable in Options → Display. Mesh geometry, function evaluation, fade, contours and triangle counts remain unchanged. Function switches still build synchronously; the reported headset results are qualitative, not instrumented benchmarks.
- Options → Navigation contains Standing (default) / Seated and three full-surface size presets (1×, 2×, 4×). These mean 1, 2, or 4 virtual meters per mathematical unit, uniformly on all three axes. In XR, changing size on the surface scales about the current tracked floor projection, rather than returning to the last selected point; this preserves the local point underfoot even after physical walking. The desktop preview changes eye clearance inversely with scale. The miniature overview is independent of this setting.
- In Seated mode, **on surface** use either controller's horizontal primary thumbstick (standard WebXR `xr-standard` mapping axis 2), or the main-menu left/right arrows, to turn 30 degrees about the viewer. Hysteresis requires returning the stick toward neutral between snaps. Turn shifts the terrain and cloudy sky consistently without modifying head tracking, translation, or scale. Standing mode continues to use natural physical turning. The main-menu arrows also support a seated desktop preview.
- First trigger on terrain selects and inspects; a second trigger within 500 ms from the same controller on the marker or a nearby point travels directly to the original selected point. Proximity tolerance is limited and distance-aware; unrelated targets and presses do not trigger travel. The previous Go to point menu button remains available and high/boundary targets retain the same restrictions. Desktop double-click/tap uses the equivalent gesture. Ray intersection remains event-driven, not every frame.
- Grip on either controller summons and expands the menu **directly in front** of the viewer. The panel remains where it is placed rather than moving after every teleport. The browser entry page and main menu now emphasize grip-to-summon and the double-trigger gesture. Keep the diagnostic training scene unchanged until interaction conventions settle; a future tutorial may teach these conventions explicitly.
- Navigation and Display tabs keep the spatial options page compact. All changes are restricted to the Gamma experiment; no change to the older shared runtime, harmonic sculpture, mobile pages, or publication registry.

Validation: extended Node tests check all three sizes, exact floor alignment, scaling about a walked-away-from-anchor pivot, turning about current viewer position and its inverse, thumbstick neutral release, and timed same-input/proximity selection guards. Existing Gamma geometry/contour tests, 120 harmonic geometry cases, and shared interaction tests passed. Physical testing of v0.2 navigation is pending.

For the next headset test: compare 1×/2×/4× at the same pole and at a high viewpoint; try seated 30° turns with one controller and the menu arrows, check that the same location remains underfoot when changing scale or turning, and compare direct double-trigger to explicit Go to point. Check that single trigger selects without traveling, a distant or late second press only selects, menu summons centrally, and travel does not summon or move the panel unexpectedly. Keep clear of physical obstacles, particularly at larger relative scales; there is no terrain collision-following or physical-boundary replacement.

### Gamma v0.3 — larger terrain and optional surface-following glide

Author's physical v0.2 feedback: double-trigger teleportation works well (500 ms window was comfortable), 4× is preferable to 1× and makes the terrain feel building-sized; try 8× and 16× for cliff/valley-scale landscapes. Approaching, looking up at, and ascending the poles are particularly interesting. The circle from minimizing the centrally summoned menu can obstruct the view; replace it with a grip-controlled show/hide menu. Experiment with continuous travel analogous to the mobile exploration without making it mandatory.

- Uniform 1×, 2×, 4×, 8×, 16× presets (one to sixteen meters per mathematical unit). Geometry, triangle counts, mathematical heights, and fade thresholds are unchanged; the overview miniature is independent. Extend the immersive camera/raycast range and scale the world-oriented sky at the largest sizes so distant cliffs and faded pole tips remain in range. The XR inspection marker grows with viewing distance within a bounded physical-size range.
- Hop remains default and retains instantaneous double-trigger/Go to point behavior. Options → Navigation → Glide enables smooth travel between the current surface location and a selected target, only when already in surface view (travel from Overview still hops). The path follows the straight segment in the complex plane and evaluates the mathematical height along it, preserving head orientation and independent physical tracking. Unlike the mobile 240–900 ms animation, use a cubic ease in/out parametrized by approximate 3D arc length with a nominal peak speed of 2 m/s. Long journeys at 8×/16× can take significant time. Travel can be stopped with trigger, grip, seated turn, or other navigation changes; desktop click cancels. Frame-time steps are clamped so a stalled frame cannot produce a large catch-up jump. Stop on loss of viewer tracking.
- Reject glide if the sampled route leaves the valid domain or crosses a high/faded region; include exact closest-approach parameters to Euler poles and refine steep sections. If physical walking has moved the tracked floor more than 1 m from the mathematical surface, use Hop first to re-anchor. A rejected glide never silently teleports; select another point or switch to Hop. This is not a terrain collision system or an automatic route planner; direct Hop remains essential, especially at the largest scales.
- The Gamma-specific panel's × now hides it entirely. Either grip toggles visibility; when shown it is placed centrally, and ordinary travel does not reveal a hidden menu. Glide hides the menu while moving; squeeze grip to stop and reopen it. Other experiments retain their existing menu behavior until conventions stabilize.
- Desktop exposes the same scale and travel choice; the surface eye offset changes relative to the terrain. The actual XR locomotion comfort, menu behavior and large-scale clipping need physical headset validation. Use a seated or clear physical space, begin with short low-altitude glides, stop if uncomfortable, and compare Hop with Glide on both headsets.

Developer checks: all five scales and floor-pivot mapping, 3D arc-length glide, onset/end positions, nominal speed, precise height evaluation, allowed/blocked routes including exact narrow Euler pole crossing, and a steep pole ascent. Gamma mesh/mathematical and contour checks, 120 harmonic cases, and shared interaction tests passed. No changes to mobile, registry, tutorial, harmonic exploration, shared runtime or mathematical model.

### Gamma v0.4 — express glide, thumbstick locomotion, forgiving selection

Author feedback on v0.3: Glide is promising but much too slow; try accelerating in the middle of longer journeys, and add thumbstick-controlled movement as a potentially preferred navigation method. 16× is sufficient for the scale experiment. Double-trigger selection becomes harder at larger scales, sometimes even when aiming at the location sphere; make the activation region relative to scale and range.

- Glide now uses a quintic smootherstep along the existing sampled three-dimensional arc length. Both speed and acceleration start/end at zero; nominal peak speed increases with trip length L in virtual meters as min(20, 2.5 + 1.5 sqrt(L)) m/s, with a minimum duration of 0.65 s and duration otherwise 1.875 L / peak speed. For example, 10 m takes about 2.4 s, 100 m around 10.7 s, and 200 m around 18.8 s, versus the old 7.5 s, 75 s and 150 s. This is experimental, opt-in, can be stopped, and does not change the permitted path or mathematical heights.
- Thumbstick movement is On by default, independently of Hop/Glide; turn it Off under Options → Navigation if desired. On the surface, hide the panel, then push either standard primary stick forward/back (relative to horizontal head direction); release immediately to stop. A neutral-release guard prevents unexpected starts; quadratic response beyond a dead zone gives fine control near center; a short acceleration ramp plus scale-dependent top speed (2.5 sqrt(scale) m/s, 2.5–10 m/s over 1×–16×) supports long traverses. In Seated mode horizontal-dominant input remains 30° snap turning, with no simultaneous forward movement. The stronger of two sticks wins, and stick movement can interrupt Glide. Opening the panel, tracking loss, navigation/settings changes and busy geometry states stop stick movement. No device-specific button mapping.
- Surface steps are evaluated mathematically, with arc-length-limited travel and checks near Euler poles/boundaries. Steps shorten near steep slopes or prohibited regions; they preserve the tracked physical floor offset rather than overriding head tracking. If off-surface after physical walking, use Hop to re-anchor; this remains a navigation experiment, not full collision physics. Desktop: click the surface canvas, hold W/S and release to stop, with the same speed and mathematical motion constraints.
- A second trigger within the existing 500 ms and from the same controller checks the marker using an analytic ray-to-center tolerance rather than requiring exact mesh intersection. The acceptance cone widens with distance and has a scale-dependent bound; the nearby-surface fallback is likewise scale-aware. Distant markers are moderately larger visually; a missed, late, or different-controller activation cannot automatically travel unless it satisfies the same established selection rules. First selection still uses the actual rendered surface, and invalid high/edge targets remain excluded. 1×–16× presets unchanged.
- Tests: quintic glide speed and endpoints, larger-distance timing, analytic marker hit/miss (including scale, range, behind-controller and different-controller cases), stick dead zone, neutral latch, forward/back, axis dominance, scale-dependent speed, slope-following and blocked narrow-pole motion, plus existing Gamma mathematics, mesh/contour, harmonic and shared XR interaction suites. Physical v0.4 testing remains outstanding.
- Keep the mobile exploration, mathematical model, shared runtime, XR demonstration, spherical harmonics and registry unchanged.
