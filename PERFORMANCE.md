# Performance report — MRBD calendar v1.1.0

Target supplied by the user: 600 × 600, hard-locked 30 Hz, approximately 2 GHz
CPU / 1.9 GB RAM, 500 Kbps / 150 ms network, directional pad and Select only.

Previous simulator measurement (user-supplied): grade A, startup about 0.9 s,
174 KB / six requests. This was not independently reproduced.

## Completed measurements

For the default Today view in the 2026 calendar window, compare identical
critical response-body sets from the previous project and this build, excluding
HTTP headers, platform manifest discovery, favicon requests and deferred cache
warming. Brotli and gzip comparisons were computed using the same compressor
settings for both releases (Brotli quality 5, Node default gzip). The optimized
Brotli result was independently confirmed by actual HTTP GETs against the
included local preview server.

| Metric | Previous project | v1.1.0 |
| --- | ---: | ---: |
| Critical files / requests | 6 | 2 |
| Raw critical response bodies | 99,952 B | 37,476 B |
| Brotli q5 critical bodies | 12,630 B | 11,732 B |
| Gzip critical bodies | 13,616 B | 12,292 B |
| 2026 calendar JSON, raw | 78,313 B | 16,157 B |
| 2026 calendar JSON, Brotli q5 | 5,359 B | 4,388 B |

Raw critical bytes down 62.5%; raw year bytes down 79.4%; comparable Brotli
critical bytes down 7.1%. Request count down two thirds on a new default Today
launch. The raw numbers are not comparable to the user's 174 KB simulator
measurement, whose header/compression/warmup accounting is unknown.

The ten active cache assets total 109,398 raw bytes (about 31,908 Brotli bytes
if every response were compressed at quality 5). These are not all fetched on
the critical path. Browser caching, HTTP behavior, host requests, service-worker
registration and prior localStorage route can affect actual transfer counts.
The entire canonical data directory remains available for verification, not
runtime fetching.

## Design choices

- Inline critical CSS and dependency-free module. Default shell has focusable
  controls and a loading state before calendar data arrives. The list chunk
  loads when Upcoming or This week is selected (including a persisted list).
- Packed, hashed static data: indexed titles, typed code fields, bit flags,
  optional notes and implicit civil date ordinals. Individual day decoding is
  on demand; no whole-year rendering or repeated full-year validation.
- Maintain original canonical JSON and ICS; all 1,826 decoded dates exactly
  match canonical content, ranks, colors, notes and obligation/penance flags.
- No continuous animation, requestAnimationFrame loop, canvas, image downloads,
  particle effects, video, external fonts or runtime dependencies. Introducing
  a fixed timestep or Web Worker here would add overhead to a static calendar.
- Held directional keys limited to 30 accepted repeat updates/second. Separate
  presses and Select operate immediately. No animated scrolling or transitions,
  no per-frame allocations; list DOM created detached then committed once.
- Offline work is deferred until first content. Installation caches shell first;
  subsequent cache preparation fetches missing assets sequentially and reuses
  the first valid calendar download. No network requests for old builds' raw
  canonical year files. Version isolation and incomplete-cache status tested.
- Local preview serves Brotli/gzip and immutable hashed assets. GitHub Pages
  manages its own response headers; the service worker handles offline caching.

## Tests

See test-output.txt for exact completed output. Calendar (16 groups), compact
runtime (4 groups), simulated worker (8 checks), live local HTTP (2 checks)
and DOM emulator (5 checks) passed. Browser benchmark was attempted, but Chromium
is unavailable or cannot launch in this environment. Real glasses are not
connected. No post-upgrade startup time, FPS, dropped-frame percentage or
simulator grade is claimed.

## Desktop benchmark

From the project directory, using Node 20+:

```sh
npm install --no-save --package-lock=false playwright
npx playwright install chromium
npm run test:performance
```

Google Chrome installed locally can also be used. The test starts a local
server, resets the browser cache, uses 600 × 600 CSS pixels, 150 ms CDP latency,
62,500 bytes/s download/upload and approximate 4× CPU slowdown. It tests initial
Today readiness, D-pad transitions, input-to-next-rAF samples, main-thread
long tasks and cache-complete offline reload. The rAF sample is an approximation
of next-frame latency, not an actual frame presentation or hard 30 Hz test.

## Real glasses acceptance checklist

1. Serve/deploy the updated app and launch in Meta's simulator. Test cold
   start with site data cleared, then repeat at the 500 Kbps / 150 ms profile.
   Record the same grade, startup time, request count and transfer fields as
   the prior 174 KB/0.9 s baseline. Do not delete your Git repository.
2. Wait for "Offline ready". On real glasses while online, repeatedly use
   directional input and Select to switch Today → Upcoming → This week → Today;
   hold Up/Down on long lists. Inspect focus visibility, no double activation,
   readable duty labels, scroll to every row, and native Back behavior.
3. If glasses-specific tooling reports frame intervals/jank, record them under
   this input load and compare with the previous release. At 30 Hz, one frame
   interval is 33.3 ms. Investigate visibly missed frames or long stalls. Static
   screens need not produce 30 frames per second when nothing changes; assess
   responsiveness during input and actual screen changes.
4. Disconnect internet after offline readiness, preserving the normal phone
   device connection. Close and reopen the app and visit all three screens.
   Repeat in simulator offline and test day/year boundaries. Resume online
   afterward. Cache eviction requires another online launch.
5. Report measurements from both the simulator and physical glasses. The
   simulated 100% janky-frames hint alone does not establish hardware jank.

