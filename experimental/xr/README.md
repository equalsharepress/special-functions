# Experimental mathematics lab — v0.1

This is a deliberately isolated, controller-first WebXR sandbox for Meta Quest 3 (and potentially other compatible devices). It is **not** a release of the book explorations. No entries are added to the publication registry; the mobile HTML, index, QR aliases and existing assets are unchanged.

## Start here

Open [the XR lab index](./index.html) through an HTTPS web server (e.g., GitHub Pages). No build step, native application, or developer mode is needed to open the hosted pages. The WebXR session button uses runtime feature detection. The pages also have a desktop/mobile browser preview, with normal HTML controls and orbit gestures.

- [WebXR test scene](./webxr-demo.html): simple cube and rings, trigger-based color change, tracked pointers, single- and dual-controller manipulation, world-space controls, session lifecycle.
- [Spherical harmonics](./spherical-harmonics.html): real and complex harmonics, n=0..12, -n ≤ m ≤ n, phase or sign color, unit-sphere/radial morph. The object is stationary until manipulated.

## Quest 3 first-pass checklist

1. Open the test scene in Quest Browser. Verify the **Enter VR** button appears and opens an immersive session.
2. Look around and lean slightly. The world should stay stable; no artificial locomotion is implemented. Verify the panel is readable from seated and standing heights.
3. Point either controller at the cube and pull the trigger. Verify the color and counter change. Point at the panel's Change color and Reset pose buttons and select them.
4. Point at the cube, squeeze the grip, and move/rotate the controller. Release it. Squeeze both grips to rotate/scale. Releasing one grip should not cause a discontinuity; release both and reset. The grab target is intentionally a bounding sphere to accommodate narrow or separated lobes.
5. Exit via system controls; check the desktop-style preview returns and re-entry works.
6. Repeat the controls in Spherical harmonics. Check n,m bounds, real/complex selection, sphere/radial endpoints and intermediate morphs, reset pose, comfortable scale, and smooth head tracking. Report frame stutter, clipping, legibility, orientation, control conflicts, or anything uncomfortable.

Use a clear physical space, or remain seated. Do not walk beyond the headset boundary. No hand tracking, teleportation, passthrough, anchors or mixed-reality sessions are implemented in v0.1. Those are future experiments.

## Mathematical provenance

The source is [explorations/spherical-harmonics-explorer.html at commit 21f7ff58](https://github.com/equalsharepress/special-functions/blob/21f7ff58b4f3d21dfe4c28070785edc774786105/explorations/spherical-harmonics-explorer.html), blob SHA `669a89fcd67c2f2c327e11f7ca2ba2b7a7445eca`.

The associated Legendre recurrence, Condon–Shortley convention, normalization, negative-order complex convention, seam-normal averaging, and phase/sign color scheme are retained in `harmonics-model.js`. This is a snapshot-derived implementation, not an import from the mobile page. The mathematical coordinate frame remains z-up; the XR adapter rotates it to y-up. The v0.1 default mesh is 120 × 192 angular subdivisions (46,080 triangles) versus the original 160 × 256 (81,920 triangles). Its amplitude normalization uses the sampled maximum, as in the original. The original sampling resolution remains available as arguments to the mesh builder.

New continuous geometric morph: r = (1-t) + t |Y| / max|Y|, t in [0,1]. Real sign and complex phase coloring are preserved throughout. The display scale transform is independent of this mathematical morph. The two endpoints reproduce the original representations, subject to sampling resolution. The radial graph can be degenerate at nodal points, as in the original.

## Development structure

- `xr-lab.js`: shared experimental scene initialization, VR capability/session lifecycle, floor-relative placement, spatial canvas panel, tracked ray selection, grab state, and animation loop. Used only by these two XR pages.
- `harmonics-model.js`: reusable mathematical mesh generation independent of UI and camera.
- `demo.js`, `spherical.js`: page-specific controls and state.
- `lab.css`: ordinary browser UI; immersive UI is rendered into the scene.
- `math-smoke.mjs`: optional Node smoke tests for recurrence, normalization, finite sampled geometry, index count, radius bounds, and parameter validation.

All runtime dependencies are pinned to Three.js 0.186.1 from jsDelivr, matching the original harmonic page. The prototype requires internet access to load this dependency. There is no dependency on an existing mobile HTML file at runtime. Keep future changes under this directory until demonstrated reuse justifies extracting modules shared with the mobile collection. Use small commits/PRs to record experimental decisions and results.

For optional numerical testing with a recent Node.js (22+), install Three.js 0.186.1 in the checkout without modifying tracked files (e.g., `npm install --no-save --no-package-lock three@0.186.1`), then run `node experimental/xr/math-smoke.mjs`. Do not commit node_modules. The pages themselves need no npm installation.

## Initial validation

- JS module syntax checks and 60 geometry cases passed against the pinned Three.js version.
- 2026-12-17 — GitHub Pages deployment confirmed. Both live browser previews loaded and rendered successfully in Chrome. Checked cube color change/counter, harmonic degree selection, complex/real switching, and sphere/radial endpoints visually. Unsupported desktop immersive VR is correctly disabled.
- Physical Quest 3 session, tracked controller interaction, spatial-panel legibility, comfort, and performance remain untested.
- First-pass interaction design intentionally prioritizes VR stability, controller input, and learning rather than production quality, hand tracking, or AR.
