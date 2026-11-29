# Rendering performance

## 2.0 campus scene

The release retains High geometry, shadow and reflection settings, the bounded upload path and the two-worker decoder. In the final sculpture comparison, all six campus and lake metrics stayed within the existing thresholds relative to the immediately preceding campus build. The two Beigong Hall qilin add nine draw calls to the measured forecourt view. The older frozen scene remains faster in the matched campus and lake tests. Larger visible geometry and higher draw counts are especially apparent around the lake. The older reference, thresholds and original verdicts remain available for subsequent comparisons.

## Lake orbit

In an unselected overview more than 180 metres above the water level, opaque draws whose published instance rows all carry the same supported material can use a program compiled for that material. Closer views use the shared opaque program to keep fine shoreline edges stable between frames. The shared program also draws the first frame. Once its GPU fence signals, eligible views prepare one optional program at a time during idle periods on browsers supporting KHR_parallel_shader_compile. Each material can use its program as soon as its link has been checked. The same idle queue prepares a clear-summer foliage program for the High HDR overview. It retains the original leaf masks, wind, shadows and lighting. Returning to a close view stops further submissions. The program uses the original vertex transforms, texture samples, shadow filter and lighting equations. Mixed-material draws, combined mesh pages, picking and shadow-map rendering continue through their existing programs. A browser with WEBGL_multi_draw can submit consecutive visible ranges of one vertex array together in their original order. Picking still checks each range separately.

In **高 · 流畅远景**, distant ceramic roof columns can join the tops of consecutive tile courses. The alternate index buffer references the original vertices. It preserves each eave and ridge course and uses per-mesh bounds on projected tile pitch and surface error. The native mesh is drawn when the pitch exceeds one physical pixel, surface error exceeds 0.20 pixels, or the view approaches the underside. Shadow maps and reflections use the native columns.

During a clear-weather orbit more than 180 metres above the water, both High presets can reuse reflected geometry for up to a quarter of a second of animation and 12 metres of camera travel. The capture stores colour, depth and its actual camera transform. Its guard band preserves the original reflection pixel density. The water shader projects into the capture and uses the current sky where old geometry no longer covers the reflected ray. The water surface and ripples are drawn for each new frame. Stationary, close, selected and off-axis views use the ordinary mirror.

For a steady default High orbit above 560 metres, the renderer can retain a capture for up to half a second and 24 metres of camera travel. It checks the projected displacement against a 1.65-texel budget using the published scene geometry and the current reflected camera. Nearby moving bodies must pass their own displacement check. Camera turns, unrecognized scene data and changes to published geometry restore the ordinary capture schedule. At depth discontinuities the water shader checks adjacent depth samples before accepting a reprojected reflection.

Reflected people and sports use the visible water window. When that window excludes a complete group of posed bodies, the renderer skips its reflection draws. Tests compare the final colour image from both paths at the same poses. Keep walkers' route progress independent of pose uploads. Sports resume their simulation when they return to view.

For selection and routing, invalidate the shadow map when a changed owner can contribute to its depth. Use both the previous and current selection, route membership and detail state. A change to a panel can require placing labels again without changing the 3D image. For cross-campus performance checks, count actual draw submissions, shadow refreshes and uploads separately from resources loaded once per WebGL context.

The five-second motion benchmark covers approximately 43 degrees. For an entire lake orbit, keep its camera distance, render targets and angular velocity of 0.00015 radians per millisecond, and continue through 360 degrees. Report whole-circle frame rate, P95 frame interval and the slowest 45-degree sector. Run with animation enabled to include moving foliage, water and pedestrians. Keep reduced-motion results separate. Compare the same preset on the preceding build and retain the independent frozen reference.

## Tree rendering

For the default High aerial view, 36 original deciduous leaf meshes have three calibrated sets of leaf cards. Selection uses physical projected size, the live camera, and the verified original tree transform. Each retained card keeps its original UVs, normal, seasonal colour and wind inputs. The data also records the water footprints used to exclude shoreline crowns. Both dedicated and shared-page mesh uploads must publish their water geometry before these sets can be used. Walking, nearby trees, willows, winter, picking, shadows and reflections use the original meshes. To verify an aerial optimization, count the alternate geometry actually submitted across the orbit and compare close views and reflection attachments at the same animation time.

The two canopy materials share a dedicated lighting program in the main scene and its reflection. The program retains the authored leaf cutouts, wind displacement, seasonal colour, transmitted light and shadow sampling. Non-uniform instance transforms use the same normal calculation as the general surface shader. Picking and shadow-map draws retain their own programs.

The quality selector also offers **高 · 流畅远景**. It uses the High render targets and the existing native tree meshes at three levels of detail. Screen coverage is evaluated separately for the main view and the reflection. Close trees, selected trees, isolated objects, picking and shadow maps keep the full-detail tree. Different entry and exit thresholds limit visible switching as the camera moves. The regular High preset retains full tree meshes at all distances.

## Lake reflections

High quality derives its reflection coverage from the published water triangles. A grid with a target cell width of seven metres follows the shoreline. Neighbouring occupied cells can share one projected rectangle, up to eight cells on either axis. An empty cell ends the rectangle. This keeps the CPU projection cost bounded while allowing more geometry behind dry parts of a bend to be culled. The existing ripple and filter padding, clipping fallbacks and reflection target still apply.

For a pixel comparison between coverage grids, render both from the same camera and freeze the actual pedestrian poses as well as the scene time. For performance, measure a continuous orbit and an eye-height walk separately. They expose different visible geometry and reflected views.

## Geometry uploads and surface shading

The scene decoder publishes vertices and indices in their original order. The renderer plans at most 384 descriptors at a time, groups up to 96 adjacent records into each upload of at most 512 KiB, and stores several runs in a checked GPU allocation of at most 2 MiB. The vertex and element offsets stay local to each logical mesh. Existing manifest-certified draw pages keep their storage layout. A larger individual mesh has its own buffer. Publication still drives water coverage, picking and the original upload time budget. A failed allocation returns to individual uploads. The architecture shelter baker uses the same offsets as the renderer.

For UVs read directly from a vertex attribute, dedicated meshes larger than 512 KiB use a 28-byte GPU vertex when both texture coordinates of every vertex have an exact normal binary16 representation or are signed zero. During a relief bake, the same check identifies meshes of 128 vertices through 512 KiB that can share a mixed-width upload. The renderer verifies the source values while writing into one reusable 512 KiB allocation, records each mesh's offset and stride, and releases the scratch after loading. A dedicated binary16 staging buffer can be released as soon as WebGL has copied it. WebGL expands the two attributes during vertex fetch. Positions and normals retain all six original binary32 words. An inexact coordinate keeps the full 32-byte vertex. The decoder and CPU geometry queries consume the original byte stream.

Some meshes use a pair of local position coordinates as their authored UVs. The relief bake checks meshes of at least 512 vertices for a fixed XZ projection or the planar projection selected by the largest absolute normal component. At GPU upload, each UV word must equal its source position word, including the sign of zero. A qualifying mesh stores the original six position and normal words per vertex and a four-byte marker for the whole mesh. Large dedicated uploads reuse the same 512 KiB scratch and append the marker in the final slice. All passes use the same UV selection. The existing shared draw pages retain their original indexing and vertex layout. A failed UV check uses the ordinary upload.

For fixed, uniformly ceramic geometry, the world-space extent bounds the distance from the camera to every original vertex and triangle. When that entire extent clears the clay detail fade endpoint by a metre, a specialized fragment shader evaluates the original material at the end of its fade. Fog, rain, snow, incident light and shadows still use their original inputs. The vertex shader and topology are identical in both paths. The post-process resolves multisample depth only when the contact effect reads it.

## 1.5.6 default policy

The High CPU experiment now defaults on when no choice is saved, following explicit acceptance of its CPU-versus-frame-pacing tradeoff. Saved off/on choices are preserved, and the lighting-panel switch remains available. The kernel, arithmetic, scene assets and rendering settings are unchanged from 1.5.5. The original enabled-path results and negative combined pacing verdict below remain unchanged; changing the default does not turn that verdict into a pass.

Against a frozen 1.5.5 distribution, eight fresh local-browser ABBA startup runs measured first-render medians of 1,321.20 and 1,348.00 ms and original-fence readiness of 1,460.00 and 1,475.65 ms. The original five-percent startup and reported-heap checks passed. The separate 16-case immediate-input screen did not meet all original five-percent limits: first zoom-out P95 submission spacing had a ratio of 1.2926, while event-to-render-return P95 was 1.0474. Maximum observed idle callback duration was 2.30 ms. These cold-input results are distinct from the settled 192-case results below and remain a limit of the enabled path.

All 540 JavaScript and 23 packaging checks passed. Fresh-browser checks verified that no saved choice starts enabled, an explicit saved off choice survives reload, toggling off releases the arena, and enabled offline loading and context recovery work. Scene inputs, kernel bytes and rendering settings are unchanged; this patch changes the preference policy and version only.

## 1.5.5 High CPU work

The lighting panel offers an explicit High CPU experiment, off by default. When enabled, High can batch original visibility classification and ordered instance gathering in a separate fixed 16 MiB CPU arena, prepared cooperatively during idle callbacks. The original Float64 decisions, `Math.hypot`, SIMD group instructions, detail thresholds and record bits are preserved. Unsupported states, incomplete preparation and failures retain the original scalar path. Disabling the option, invalidation, quality changes, disposal and context loss retire scheduled work and every arena view. The saved choice is independent of the quality preset; Medium and Low retain their existing paths.

The scene assets, model detail, source images, shaders, shadow/reflection targets, antialiasing, GPU upload policy and two-frame queue remain unchanged. This update targets CPU rendering cost; submission cadence, interaction latency and physical presentation remain separate measurements.

The retained accelerator comparison with unchanged 1.5.4 completed 192 qualified input originals in four paired blocks, across two views, three qualities and rotation, pan and both zoom directions. Conservative aggregate High ratios were 0.94581 for render-wall median, 0.95498 for render-wall P95, 1.00027 for median submission spacing, 1.02962 for P95 spacing and 0.98102 for event-to-render-return P95. The initial 16-case screen's 8.7% CPU reduction is not the complete result: the full comparison measured about 5.4%. One CPU block was approximately flat rather than improved.

The combined adoption gate remains negative. High campus zoom-out P95 spacing increased about 14.4%, and High lake rotation about 8.7%; several unchanged control cells also exceeded their original limits. No thresholds or original verdicts were changed. These results characterize the tested enabled accelerator path before its UI preference gate; they do not establish better pacing in every operation, input-to-photon improvement or stable 60 FPS. The explicit option makes the CPU tradeoff available while preserving the default scalar High behavior.

The additional High arena is an explicit 16 MiB allocation only when the option prepares successfully; a JavaScript heap reading alone does not measure all retained native memory. Strict image, ordered-stream, lifecycle and default-loading checks are separate from the negative performance adoption verdict.

The final optional build passes 540 JavaScript and 23 packaging checks. With the option enabled, twelve complete before/after RGBA and HDR pairs and their ordered instance streams are byte-identical across all three qualities; six actual context recoveries pass. At 96 real reference motion states, all 288 main, shadow and reflection stream/ordered-plan comparisons are exact. Actual local-file loading, enabled recovery, disposal, UI on/off, saved-choice reload and narrow-layout checks also pass.

With the option off, eight fresh local-browser ABBA startup runs measured first-render completion medians of 1,276.70 and 1,278.85 ms for reference and candidate; original-fence readiness was 1,399.05 and 1,401.65 ms. The original five-percent startup and reported-heap limits passed, as did a separate 16-case immediate-input screen. These default-path checks do not change the enabled-path pacing failures above, measure physical presentation or predict public-network loading time.

## 1.5.4 lossless startup transport

The unchanged complete scene has 99 chunks. Explicitly approved integer delta coding is selected for 70 chunks; one retains the existing modern codec and 28 retain legacy. Selected compressed bytes fall from 100,255,740 to 86,273,657, a 13.95% reduction. Three deterministic packs replace 99 chunk requests. Every original gzip and script fallback remains in the distribution, so archive size and selected network bytes are separate quantities. No geometry, textures, instance order, shadow/reflection resolution or antialiasing settings are reduced. Startup still waits for the complete scene and required rendering resources.

Matched fresh hardware-Chrome runs used High, 1440 × 1000 at DPR 1, two alternating ABBA blocks per profile, the unchanged startup observer and original application fence. The network model applied 300 ms scene-response latency and one shared 4 MiB/s budget. Median first-render completion fell from 26,935.55 to 23,480.8 ms (12.83%); both blocks improved and the original ten-percent network target passed. This is a controlled network model, not a universal public-site loading time or physical presentation measurement.

With local unshaped IO, first-render completion changed from 1,206.5 to 1,256 ms and reported uncollected heap from 154,000,160 to 158,935,941 bytes. Both stayed within their predeclared five-percent limits; local loading is not claimed to be faster. No forced garbage collection or extra GPU fence was used. Direct BYOB reads transfer the final per-chunk buffer rather than accumulating temporary network backing stores; compressed ownership stays bounded and is released after decoding.

Independent checks compared every original decoded byte and compiled instance record for all 99 chunks. Twelve complete RGBA and HDR pairs across High, Medium and Low were byte-identical, with six completed-scene context recoveries. Real-browser failure tests also covered a missing first pack and context loss during headers and body transfer. Local-file loading, disposal and quality persistence passed. These checks cover the stated fixtures and preserve the existing interaction-performance limits below; they do not establish stable 60 FPS.

## 1.5.3 response-focused update

Medium and Low can reuse at most two optional instance-buffer stores per main, shadow and reflection pass, with at most six stores and a shared 64 MiB GPU reservation budget. Each store has explicit reader/fence ownership. Busy, unsupported or failed allocations use the original base buffer; the frame-admission queue remains bounded to two. Complete instance bits, draw order, source images and rendering settings are unchanged. High uses its original upload and selection paths.

Lower-tier visibility preparation uses a separate 16 MiB CPU arena, built cooperatively during idle callbacks. Stored Float32 values are widened for the original Float64 arithmetic; dimensions, ordering and fallback decisions retain their original semantics. High does not prepare an arena. Unsupported states and incomplete preparation use the original scalar selector, and invalidation, disposal and context recovery retire owned work.

The retained complete native-input comparison with unchanged 1.5.2 contains 192 qualified originals in four alternating paired blocks. Medium/Low event-to-render-return P95 had a conservative paired ratio of 0.8694755687, about 13.05% lower. Render-wall median had a ratio of 1.0002454254, effectively unchanged. All 24 input-cell regression checks passed, including the High controls. The original combined acceptance verdict remains negative because it also required at least five percent lower rendering time. This release targets the demonstrated response improvement; it does not retroactively pass that rendering target, measure input-to-photon latency or establish stable interactive 60 FPS.

The same candidate's retained DPR2 qualification includes 141 complete RGBA and 141 HDR rasters, 75 High captures and nine actual context recoveries. Fresh controlled-Chrome checks independently verified 12 exact before/candidate RGBA and HDR pairs across all three qualities, desktop and narrow views, isolation and night lighting. Six actual context recoveries, preset persistence, owned-buffer disposal and local-file loading also passed. These finite fixtures do not certify every campus view or physical phone.

A fresh comparison with the unchanged 1.5.2 build completed all 12 startup/motion stages and passed the six original recheck lines:

| Metric | Candidate/reference ratio | Original result |
| --- | ---: | --- |
| First-frame submission time | 0.96818 | Pass |
| First-frame GPU-ready time | 0.94729 | Pass |
| Reported JavaScript heap | 0.99408 | Pass |
| Campus animation submission rate | 0.99721 | Pass |
| Lake orbit submission rate | 1.01093 | Pass |
| Lake main-thread median time | 0.95489 | Pass |

These controlled samples retain their original viewport, profiling and threshold scope; submission rate is not physical presentation FPS. The separate older-scene historical comparison could not complete within the available resource boundary. No new pass against that older scene is claimed, and its original assets, thresholds and prior results remain unchanged.

Two additional lower-tier LOD variants passed semantic tests and lossless captured-state replay, but their fresh 32-case application screens did not establish a consistent improvement without tail regressions. They are excluded. Their component timing reductions must not be added to the retained response result above.

## 1.5.2 maintenance release

This release updates project status, maintenance guidance and versioned packaging. Rendering behavior and scene content remain those of 1.5.1; only the runtime version identifier changes. It introduces no accepted performance optimization. The retained 1.5.1 results below describe their original build and run, not a new benchmark of 1.5.2.

The subsequent investigations produced isolated implementations and correctness checks, but none established repeatable complete-viewer gains without interaction regressions. Their current disposition is:

| Candidate | Finding and adoption status |
| --- | --- |
| Additional reflection mask | Interaction comparisons had inconsistent gains and regressions in some zoom measurements; not adopted. |
| Group-support visibility, full-instance bindings and strict WebAssembly selection | Group skipping preserved recorded plan output but did not establish a reliable complete-planner improvement; one variant was slower. Binding gains were inconclusive, and WebAssembly had input-response regressions. Not adopted. |
| Removing unused default-framebuffer depth | Repeated submission-rate gains accompanied worse zoom tail spacing. Offscreen scene and shadow depth remained intact, but the interaction no-regression check failed; not adopted. |
| Worker rendering and bitmap publication | Complete-frame ownership and publication were exercised. Main-thread callback improvements did not establish consistent complete-frame throughput gains; not adopted. |
| Submission when GPU capacity and bitmap publication are ready | Implemented in isolation and passed fixed-state image comparisons. Continuous-input performance and native trigger timing remain unverified; not adopted. |

These candidates and their detailed evidence stay in the local research archive. They are not included in the website or asset package. Fixed-state pixel equality does not establish continuous-motion fidelity, lower input latency or stable screen FPS. Submission throughput, main-thread callback cadence and physical presentation must remain separate measurements.

## 1.5.1 renderer integration

The singleton-binding, pass-local texture-binding and hierarchical-plane changes passed 478 JavaScript checks and 19 packaging checks. Ten full-resolution comparisons of the rebuilt package were byte-identical to the preceding maintained build. Picking, walking, quality persistence, a narrow viewport, context recovery and local-file loading also passed.

All 24 original performance stages completed. Both the incremental and unchanged frozen-reference comparisons passed their six original thresholds in the retained run. Trusted-input captures showed lower pan and rotation CPU medians, but no consistent submission-rate improvement; one zoom arm had worse CPU tail latency. These changes reduce rendering work without establishing stable interactive 60 FPS. Historical release measurements below retain their original scope.

## 1.5.0 release validation

The maintained release uses WebGL 2 and starts fresh viewers at High. The slower WebGPU experiment is excluded. Stable interactive 60 FPS remains an open target.

The exact release build passed 452 JavaScript checks and 17 packaging checks. Ten full-resolution fixed-state comparisons against the retained complete-program WebGL build were byte-identical. Trusted picking and walking, explicit quality switching and persistence, a narrow viewport, real WebGL context loss/restoration and local-file loading passed. This covers those fixtures and interactions; it does not certify every campus view or physical phone.

The unchanged frozen-reference protocol completed three alternating pairs under matched browser, renderer, viewport and quality conditions. Five of six checks pass; first-frame submission remains above its original threshold. The reference and current scene differ in retained model content, so these ratios do not isolate an engine-only speedup. No thresholds or frozen assets were replaced.

| Metric | Change from unchanged frozen reference | Result |
| --- | ---: | --- |
| First-frame submission time | +24.393% | Fail |
| GPU-ready time | -3.298% | Pass |
| Reported heap | +7.807% | Pass |
| Campus animation FPS | +5.295% | Pass |
| Lake orbit FPS | +3.095% | Pass |
| Lake main-thread median time | -22.967% | Pass |

Trusted-input measurements used a serial before/release/release/before order, High, the same complete scene and viewport, and no GPU timing queries. The release and retained WebGL build had similar submission cadence; no material speedup is established. These are accepted scene renders per second, not physical screen FPS or input-to-photon latency.

| Input | Retained WebGL | Release WebGL |
| --- | ---: | ---: |
| Left drag | 13.3 | 13.6 |
| Right drag | 12.0 | 12.1 |
| Wheel zoom | 9.4 | 9.6 |

Release P95 submission spacing was about 88 ms, 106 ms and 121 ms respectively, above the 16.7 ms budget. These observations apply to the retained run conditions and do not predict every device.

The historical 1.4.0 table below remains attached to its earlier source/build comparison.

## Retained 1.4.0 reference comparison

The maintained scene retains full model detail, original image resolution, shadows, reflections and antialiasing. The retained comparison covers the research-building entrance and glazing-grid correction, dormitory canopy, Resource Hotel, union building mass, Qiu roof and east sports field. All six incremental checks remain within the original thresholds; three of six checks against the original frozen reference fail. This is not a performance-improvement claim.

| Metric | Change from preceding maintained scene | Change from frozen reference | Frozen result |
| --- | ---: | ---: | --- |
| First-frame submission time | -1.151% | +20.096% | Fail |
| GPU-ready time | -1.345% | -15.200% | Pass |
| Reported heap | +5.488% | +4.893% | Pass |
| Campus FPS | +1.448% | -21.523% | Fail |
| Lake FPS | -1.034% | -26.711% | Fail |
| Lake main-thread median time | -0.847% | -25.595% | Pass |

The incremental result and the three-of-six frozen result remain separate. First-frame submission, campus FPS and lake FPS remained unresolved in that comparison. Both this and the preceding comparison passed three frozen checks; these runs do not establish a causal speedup or slowdown from the geometry changes alone. Heap API precision, shared browser processes and unobserved external GPU activity limit interpretation. All 24 phases completed with stable inputs, the registered environment decision and owned-process cleanup. Values are measurements from the retained comparison, not portable device promises. Physical-phone and whole-campus fidelity acceptance remain open.

The table above belongs to the retained 1.4.0 source/build comparison. It remains unchanged and does not describe later codec or initial-visibility candidates. The latest renderer integration results are recorded in the 1.5.1 section above; 1.5.2 preserves that implementation.

## Delivered cost reductions

- Singleton instance draws can reuse an immutable instance-buffer binding when all 28 words still match the current ordered stream. Grouped draws and changed records keep the ordinary path. The optional buffer is bounded to 4 MiB, falls back on allocation failure and is released with the engine.
- Texture bindings are reused within one draw pass. Sampler uniforms and the active texture unit retain their original behavior; pedestrian and sky callbacks invalidate the local binding snapshot. No binding state survives into another pass.
- Hierarchical visibility traversal carries forward planes whose bounds already prove that descendants cannot be rejected. Final instance selection, ordered streams and conservative fallback rules remain unchanged.
- Cache startup defers the two road meshes until the live builder actually needs them, preserving captured inputs and retry behavior. This removes unnecessary computation; the retained startup median difference of 5.2 ms does not establish a large speedup.
- Prebuilt scene loading retains lossless mesh reuse and compression, checksum verification, two decoding workers, bounded uploads, visibility caches, ordered instance streams, the two-frame GPU queue and idle scheduling.
- Decoder messages carry only the record counts, byte offsets, lengths and detail widths consumed by the worker. The complete manifest remains on the main thread; decoded scene bytes and visibility metadata remain unchanged.
- Deferred builder data, shared geometry pages and conservative visibility handling retain ordinary fallback paths. Context recovery, lazy photos and local-file/offline behavior remain supported.
- Reflection scissoring and conservative reflection culling retain full-resolution targets and fall back where bounds cannot prove a safe restriction.
- After the continuous terrain has written depth in a High reflection pass, its verified coverage can also hide rigid opaque meshes and contiguous groups of roof-tile instances. The test intersects the instance spans surviving the water mask, preserves draw order and retains spans where the ground has holes or depth separation is uncertain.

## User-selectable quality

The viewer offers Low, Medium and High in the lighting panel. New visitors start at High; a valid saved choice is restored on reload and context recovery. High retains the original meshes and rendering settings. Medium and Low retain their existing render-target sizes, source images, 4× MSAA, shadows and reflections, and select prebuilt alternative meshes for supported tree forms and curved roof tiles. Switching preserves the camera and selection; target allocation failure keeps the previous settings.

Lower tiers preserve tree locations and crown envelopes, roof planes, tile courses and ridge geometry. They reduce internal foliage and branch geometry and the subdivisions across tile arcs. Unsupported geometry keeps its original representation. Near or inspected objects use the original mesh; selection thresholds include a hysteresis band. Main, reflected and shadow views select their own detail levels from projected feature size. Reflection selection accounts for the reflected eye and target height; shadow selection uses the light projection and shadow-map size. These are intentional lower-tier approximations, not claims of pixel equivalence.

Alternative mesh resources share the original instance records and conservative visibility bounds. They are baked, decoded and uploaded through the existing scene pipeline, with independent draw bindings and complete disposal. Attach alternatives before initial visibility preparation, include the preset in cache keys, and clear selection history on tier changes. Do not discard complete objects or increase the general-purpose visibility threshold to obtain a lower quality tier.

Performance comparisons against the retained reference must explicitly select High. Lower-tier measurements describe a quality/performance tradeoff and must not be reported as a fidelity-preserving engine optimization. The Engine API retains High as its default; the viewer passes its saved or default High choice explicitly.

## Runtime maintenance contracts

Shader completion may overlap decoding and uploads, but the ready barrier still includes every scene, texture and program resource. Failure cleanup waits for independent work to settle; context loss cancels pending waits. The two-worker decoder and two-frame GPU queue remain bounded. Navigation consumes elapsed input time before the GPU queue check, and reduced-motion preferences disable browse-camera transitions.

The idle-built bucket index requires an Engine-owned epoch. External raw-data or bucket-order edits must invalidate it and refresh derived bounds and visibility caches; uncertain cases retain the original ordered scan. The same epoch owns cached center bounds for small ungrouped buckets. Only a conservative proof that every center lies inside every view plane may skip the repeated instance sphere tests; filters, detail decisions and ordered copying still run normally. Missing or mismatched epochs, displacement, aliases and ambiguous boundaries retain the scalar checks. Water-footprint culling likewise falls back when a safe restriction cannot be established. Reflection descriptor reuse compares the camera matrices, viewport, target and complete consumed water-footprint inputs, including in-place edits. Cached outputs are copied for each caller, and input identities are weak references. Job-owned world caches, replaced helper methods and uncertain descriptors retain the original calculation. Material 0/6/21 specialization preserves the shared sampling and lighting equations.

Pick-range culling requires a build-audited scene descriptor, the qualified browser/GPU profile, unchanged pick shaders and a complete verified scene publication. Qualification runs after rendering and yields during descriptor preparation. Only ranges proven outside the pick region may be omitted; surviving draws retain their original order and streams. Unsupported profiles, incomplete qualification, selected/isolate/explode states and invalidated scene data use the original pick path. Resize and context recovery require fresh qualification. Geometry or bucket mutations invalidate the prepared publication; rebuilding the bucket index alone must not reactivate culling. Keep the profile narrow until equivalent native-pixel and interaction evidence supports an extension.

These paths retain model detail, original image resolution, shadows, reflection resolution and cadence, antialiasing, instance/transparent order, lossless caches and offline/context-recovery behavior. Changing scene inputs still requires `npm run build:scene`; a cached runtime build cannot validate stale geometry.

### Optional transport and initial-visibility candidates

An explicitly imported codec sidecar must match its original manifest/source hash and preserve every raw-byte SHA. Choose alternatives by strictly smaller compressed bytes, not measured timings. The reviewed candidate selects 36 of 94 chunks; all original gzip and script fallbacks remain, including legacy transport for every instance chunk. Keep two workers, one job per worker, one modern-to-legacy retry within that job, and one verified publication. The local-file path remains legacy. Modern decoder and MIT notice travel with the package. A new legacy manifest never activates old optional files merely because they remain in the directory.

Track selected network bytes and retained distribution bytes separately. Keeping legacy assets means the reviewed candidate adds at least 34,728,843 bytes before metadata. Record real fallback behavior and both worker heaps; successful fallback is compatibility evidence, not proof that the modern codec improved startup.

Initial visibility preparation reuses the ordinary CPU stream generator for main/shadow views. Adoption requires the exact camera/state key, viewport and scene generation; otherwise discard and rebuild normally. Idle preparation must not create GL resources, upload buffers or submit draws. Preserve order and all quality settings, cancel invalid work, and account for retained CPU buffers. A final source-built package needs its own functional, pixel, memory and formal performance gates; evidence from an earlier candidate does not certify a changed implementation.

The local early-reflection candidate also prepares the reflection view after the required water resources are published, using exact snapshot and generation checks. Functional, pixel and recovery checks cover that candidate, but it has no completed formal frozen-reference acceptance. The preceding source candidate passed five of six frozen-reference checks; first-frame submission remained above its original threshold. Incremental startup diagnostics do not close that failure or establish sustained FPS or visual improvement. The historical table above remains tied to its original build.

## Validation protocol

Validate modified geometry and interactions in actual desktop and narrow-screen WebGL views. For rendering-path changes, compare matching cameras, state, ordered instance streams and final pixels where equivalence is expected. Include real context recovery and offline loading; unit tests do not replace these checks.

Formal comparisons retain the original 24 stages: three alternating A/B pairs and three alternating frozen-reference/B pairs, with startup and motion recorded separately. Compare matching builds, viewport, browser and quality settings; use the original median formulas and thresholds. Never replace the frozen reference, relax thresholds or repeat unchanged failed candidates to obtain a pass. Preserve source identity, raw samples, failed attempts and cleanup receipts in the local evidence archive.

For continuous-input comparisons, record the actual native pixel ratio, viewport, input delivery, controller consumption, submitted camera and complete render work. An identical command plan does not prove identical submitted camera paths. Keep native and overridden pixel ratios distinct, qualify input before timing, and report every direction's spacing and input-response tails alongside aggregate throughput. Removing diagnostic observers requires a separate equivalence check. An aggregate gain cannot override a repeated directional regression.

Worker or readiness-driven scheduling must preserve the original input clock, bounded GPU queue and ownership of each complete frame. Match rendered camera state, bitmap publication and label updates through resize, interruption and context recovery. A fixed-view comparison or a faster main-thread callback does not certify this lifecycle or visible interaction speed.

The original frozen bundle and machine-specific measurement harness are not distributed as public product assets. A fresh checkout can run the portable tests and the exact packaged scene, but cannot independently reproduce the historical table without that retained measurement archive.

## Candidates not adopted

| Direction | Reason for stopping |
| --- | --- |
| Deferred decorative strokes | Formal incremental comparison failed the reported-heap limit. |
| Immutable texture-array storage | Texture mip and scene comparisons passed, but startup differences were near zero and inconsistent across pairs. |
| Lossless binary encoding of range metadata | Reduced script bytes, but all seven offline compilation/execution pairs were slower; no browser performance claim. |
| Repeated mesh positions and large ceramic-tile indexing | Insufficient supported reuse to justify implementation. |

These investigations are not delivered optimizations. Detailed chronological reports and intermediate captures remain local. New candidates need a substantive change or new evidence before further testing.

### Surveyed canopy and lake rendering

The canopy supplement patches instance records and their visibility bounds. Its startup pack shares the existing meshes, texture assets, detail levels and decoder workers. The original source builder uses the same fit as the prebuilt path.

Opaque main-view shaders keep the full lighting equations and use material values verified from the published instance records. Visibility planning can reject a static transformed mesh box when it lies wholly beyond a view plane or below the active shadow or reflection clip height. The box includes floating-point padding. Moving geometry, exploded views and alternate detail levels retain their original visibility tests. Keep per-view submission counts separate from frame rate when comparing a denser scene against the previous version.

The north perimeter has 149 instances of the same painted iron panel. The paint shader projects from position and normal. The prebuilt and procedural paths share vertices across unused UV seams for these panels, taking the shared mesh from 4,740 to 3,752 vertices with the same 2,308 triangles. The source corner attributes remain recoverable.

The three static Huaixin Building ceramic roofs share vertices that differ only in unused corner UVs. The indexed draw retains the original triangle order, winding and normals. The baked recovery record reconstructs the authored corners.

The trunk meshes use metric bark coordinates. The bake keeps shared position and normal records across unused UV seams and retains the original corner UVs for exact reconstruction. Root and collar vertices carry their ring identifiers. Static per-tree offsets come from intersections with the rendered soil. The main, picking, shadow and reflection passes use the same vertex deformation. The procedural builder restores the same Float32 rings and their source normal bits across quality settings.

Only the mixed-material and mapped-wood vertex programs evaluate the fitted bark roots. Foliage, masonry, ground and ceramic programs fold the bark condition at compile time. The mapped depth and reflection paths use the same root positions as picking and shadows.

The scene loader measures single-instance meshes from their decoded or generated vertices. A static water surface with zero vertical extent can use its measured rectangle when the scene has no baked water polygon. This includes the Alumni Spring and procedural scene loads. Detailed lake meshes continue to use their individual water patches.

For expensive opaque meshes, the renderer also tests the instance matrices actually submitted after frustum selection and draw merging. Surviving instances keep their order. Bounds for fitted trunks include all five root shifts, the measured collar interpolation weights and its vertical sink. Animated and non-affine records use the full draw.

At the Lui Che Woo Building, the renderer can omit consecutive courses of roof tiles hidden behind an opaque hip. The test uses the vertices and indices of the hip, the eave slab from the current instance stream, and the full transformed extent of each tile course. The main camera and the mirrored camera compute their own sightlines. Both eave courses stay in the draw. If the slab is missing, a clipping plane cuts the roof, or an instance moves outside the proven bounds, the full tile geometry remains available. The shadow pass uses all original courses.

Static ceramic tile columns can share vertices whose only differing attribute is the sign of a zero normal component. All eight attribute words participate in indexing after normalizing that sign. The high-detail triangle order, UVs, vertex positions, nonzero normal words and instance records stay exact. The relief builder restores the original signs from a compressed mask and checks the source mesh SHA-256. The procedural fallback uses the same vertex order and index type. Roof visibility continues to read the resulting positions and indices. Profiles or timing comparisons should use the same roof coverage and camera poses.

At walking height, selected masonry bodies at New Sun, Centennial Hall and two other sites can hide distant roof and facade detail. The test checks the unit cube against the published mesh, reads each wall transform from the submitted instance stream and projects the actual face from the current eye. A complete static draw is eligible only when its padded extent fits behind that face and inside all four sightline planes. The reflected eye uses its own clip plane. The shadow pass retains the entire caster geometry.

Stone paving and ashlar joints use the slope of their filtered joint profile for close-range surface relief. The footprint remains fixed while evaluating the slope. This keeps the modeled depth of the joint and resolves an unstable highlight on the teaching courtyard risers at grazing angles.

A High water reflection can also reuse depth from the sloping campus ground. The build runs `app/tools/derive-reflection-ground.py` with standard Python. It reuses the checked-in cell table when the ordered geometry and range partition match. When either changes, it reads the baked ground’s ordered triangles and cancels shared three-dimensional edges. A 12 m cell is certified only where upward-facing ground fills the cell clear of every open edge. Each cell records conservative height bounds and the required index ranges. At draw time the renderer checks the source hash, the submitted identity instance and the ranges actually drawn. It checks opaque batches, contiguous roof ranges, and the exact submitted instance rows on dense detail and foliage. Crown bounds include the full world-space wind displacement. Fragmented draws retain the largest occluded runs while preserving instance order and earlier visibility decisions. It skips them only when every ray from the reflected eye to its padded bounds crosses certified ground above the water clip plane, inside the camera near plane and with sufficient depth separation. A changed mesh or an uncovered cell uses the ordinary draw path. Run the tool without arguments after a scene bake to refresh the checked-in cell table.

The Linhuxuan pebble pattern runs in the complete surface program. Opaque instances with this material and place ID stay on that program. The other material programs omit its nine seed lookups at compile time.
