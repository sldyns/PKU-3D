# Development

[中文](DEVELOPMENT.zh-CN.md)

## Run locally

Requires Python 3.10+, Node.js 20+ and a browser with WebGL 2. Google Chrome is needed to regenerate the scene cache.

```sh
git clone https://github.com/sldyns/PKU-3D.git
cd PKU-3D
npm install
npm run setup
npm run build
npm run dev
```

`setup` downloads the versioned scene and texture package from GitHub Releases and checks its hashes. `build` creates `dist/` from the matching scene cache. Open the local URL printed by `dev`.

The build publishes the baked walking surfaces and obstacles as `walk-support-*.json.gz` and a companion `walk-support-*.js` in `dist/assets/`. HTTP visits verify the decompressed bytes against their SHA-256 digest. Opening the site from disk uses the companion script. The viewer waits for these surfaces before enabling walking or restoring a bookmarked visit.

The release and offline builds read the checked-in appearance maps. To regenerate them, use the source names and SHA-256 checks in `app/tools/build-appearance.py` for the two 2K HDR skies and three 1K height maps, and `app/tools/build-campus-horizon.py` for the six Copernicus GLO-90 tiles. Both tools take the source directory as their argument and require NumPy and Pillow. The default build uses the shipped maps directly. [Source and author credits](SOURCES.md)

For the architectural shelter map, start a local build containing the current scene and run `node app/tools/bake-campus-shelter.cjs http://127.0.0.1:8780/` using its actual port. The tool reads the full prepared structural geometry, renders the topmost height on a two-metre grid, and writes `app/assets/appearance/campus-shelter.png`. Rebuild the website to include the new image in the HTTP and offline packages.

## Layout

| Directory | Contents |
| --- | --- |
| `app/src/` | Rendering, building models and interaction |
| `app/data/` | Editable campus data and scene metadata |
| `app/tools/` | Scene baking |
| `app/tests/` | Runtime regression checks |
| `scripts/` | Asset setup, local server and packaging |
| `docs/` | Documentation and rendered screenshots |
| `dist/` | Generated website; excluded from Git |

The renderer retains some numbered internal module names to preserve cache compatibility. These are implementation identifiers; the release version is defined in `VERSION`.

## Edit and verify

For interface and documentation changes, use `npm run build`. After changing buildings, vegetation or other scene inputs, use `npm run build:scene` to regenerate the cache. Check affected buildings and interactions in the browser.

The website build runs the ground-level walker over every road edge in both directions at intervals of up to 0.16 m. The resulting access flags apply to the packaged geometry and travel in the offline bundle. When the mapped route crosses an obstacle, the planner tries other connected road segments within 24 m along the graph of each endpoint. A route with no walkable alternative remains available in the overhead map.

`npm test` runs the explicit portable suite in `app/tests/suite.json`, covering decoding, instance transfer, visibility, draw reuse and selected model repairs. See [test scope and historical checks](development/testing.md). Visual review and performance comparisons remain separate checks; see [Performance](development/performance.md).

Walking uses a bounded spatial index only as a broad phase; exact footprint and crossing predicates still decide collision. Oversized obstacles and long queries retain full-list fallbacks. Camera height follows the rendered walk surface, with short settling for paving offsets; collision limits apply immediately before follow-distance easing. Nearby walls raise the view over the complete player model. Reduced motion and entry/view changes settle directly. Unsupported excavations remain excluded until their modeled walk surfaces are explicitly supported.

Sports possession attaches after athlete movement and separation. Hand targets invert body scale and lean, and paused initial scenes keep the ball with its holder. Do not conceal contact errors by truncating athlete parts or reducing court detail.

Camera bookmarks accept `?view=lake`, `?view=gate`, `?view=garden` and `?view=campus`. A direct place link such as `?place=195` for New Sun or `?place=45` for Centennial Hall opens its place card. The card offers the street-level walking viewpoints. Direct walks include `?place=195&walk=stairs`, `?place=195&walk=south-stairs`, `?place=195&walk=court`, `?place=195&walk=inscription`, `?place=45&walk=plaza`, `?place=45&walk=carving`, `?place=125&walk=porch` and `?place=1103&walk=shore`. The lake opens at 18:30 and the whole campus at 10:30. An optional `hour` from 5 to 21 overrides the initial time in quarter-hour steps. Fix the camera, clock, season, weather, labels and canvas size for before-and-after measurements.

The four seasonal lighting presets derive from the solar arc at campus latitude. Sky, fog, glass and planar water use a common horizon color. In plan view, place IDs anchor visible SVG nodes across pan and zoom while the source layer order controls painting. Each sports court advances while visible to the main or reflected camera and resumes its previous play on return.

Directional building views fit the eight envelope corners using the current yaw, elevation, perspective and visible space beside or above the detail panel. Point-mapped gates use their declared display extent. Keep the camera offset and framing calculation consistent; a universal mobile distance multiplier cannot fit both long side elevations and roof views. Mapped envelopes may omit projecting sculptures or boundary walls, so inspect those separately rather than claiming the envelope is a surveyed model boundary.

Angle actions compact the place card on narrow screens and short landscape windows, retaining its title, view controls and an explicit way to reopen the information. Fit the camera after this layout change. Preserve keyboard focus and restore the full card when selecting a place or leaving the compact browsing context.

World labels follow each camera pose actually submitted to the renderer. Refresh them for camera motion only after the GPU queue accepts the frame, retain the idle cadence when the camera is unchanged, and calculate label placement before applying label DOM updates. Keep surviving labels visible while reading panel bounds so layout reads do not hide the focused label. Hide only labels that leave the chosen set, and write visibility, position and current-selection attributes only when their values change. Read live feature and panel data on each call; do not retain a cache that can become stale after a public data mutation.

## Maintained renderer and quality

The released viewer uses WebGL 2. Fresh viewers start at High; valid saved quality choices are restored. High keeps the complete meshes, original source textures, shadow and reflection targets, and four MSAA samples on the supported profile. Low and Medium are explicit alternatives in the lighting panel; their lower detail and target settings are quality tradeoffs. They are not evidence of a fidelity-preserving speedup.

The slower WebGPU experiment is excluded from the release. Keep research results and intermediate captures in the local archive. A lower isolated GPU interval does not establish a complete-viewer improvement or stable interactive 60 FPS.

High can prepare a separate, fixed 16 MiB visibility arena during bounded idle callbacks. Group classification and accepted-span gathering retain the original Float64 arithmetic, imported `Math.hypot`, detail thresholds and instance order; the existing SIMD group body is unchanged. See `app/tools/visibility-high-batch.wat` for the checked-in kernel source. Only Engine-owned metadata under the current scene epoch is eligible. Unsupported states, incomplete preparation and failures keep the original selector. Retire all typed views and scheduled work on invalidation, quality changes, disposal or context loss. High keeps its original GPU instance uploads and two-frame admission queue.

Since 1.5.6 this experiment defaults on when no preference is saved. Only `state.highVisibilityBatch === true` admits preparation or selection; disabling it retires the arena and retains the original scalar path. Saved off/on choices remain authoritative, independently of the quality preset. Do not present the enabled-path CPU measurements as a passed combined pacing gate.

## First-person navigation

The navigation controller in `app-v29.js` permits manual movement on open ground beyond the road graph, with mapped building, water, excavation and scene-boundary checks. Free entry uses clear ground at the requested point, falling back to a nearby road when needed. These footprint checks do not model every wall, tree, stair or gate. Ordinary speed remains 2.1 m/s; Shift speed is 8.4 m/s. Route playback retains the original graph and 2.1 m/s speed. V or the walking HUD switches first/third person without moving the player; the third-person camera retracts before mapped obstacles, and the wheel adjusts its distance. The player reuses the pedestrian meshes, with its own pose and visibility independent of ambient pedestrians. First-person eye height follows the landscape at 1.68 metres; exit restores the previous camera and label preference. Input is cleared on focus loss, page hiding and WebGL context loss. Navigation changes do not alter the baked scene.

Advance first-person input and route playback on visible animation frames before checking the two-frame GPU submission limit. Retain the bounded elapsed-time cap, movement substeps and input-clock reset on interruption; a full GPU queue must not discard ordinary movement time. Browse-camera transitions honor `prefers-reduced-motion` and use immediate framing when reduced motion is requested.

Repeated wheel input integrates each zoom goal from its input time, using one pending camera pose between accepted renders. Publish that pose only when rendering advances the browse camera. Reversal and cancellation retain the last displayed pose as their anchor; a pending pose must not move the camera when a drag interrupts zooming.

## Rendering

Surface lighting, reflected color, fog, glass and particles share a linear HDR target when half-float color rendering supports the existing MSAA sample count. The final composite applies contact shading and tone mapping once. Other devices retain the 8-bit target and antialiasing; reflection sampling reverses the display map before mixing light.

Most campus waters use horizontal meshes. The Resource Hotel garden also has overflow sheets between its pools. The selected or nearest visible water surface supplies the height for a single planar reflection. Simultaneously visible waters at different heights share that target. High-quality tree rendering specializes the same material equations without removing leaves or changing their order. Medium and Low can select separately baked tree and roof-tile meshes while retaining original geometry for close inspection; see the [quality policy](development/performance.md#user-selectable-quality).

`material-detail.js`, `water-detail.js`, `quality-lod.js` and the pedestrian runtime do not contribute static scene geometry and are excluded from the scene-input digest. Building, vegetation and landscape edits, including alternative mesh generation, still require a scene rebuild.

The water-bank field is regenerated by `tools/build-water-detail.py` during builds. It stores distance to the mapped outer shoreline of Weiming Lake; island banks and other water bodies keep their existing treatment. It is not a bathymetric model. Its source geometry and generator are hashed to prevent stale fields.

Contact shading reconstructs view-space positions from the actual asymmetric projection. Its sample pattern is unchanged. Surface normals choose sky/ground ambient light, while rain response varies by material and orientation; this does not model detailed rain shelter.

The seven-millisecond upload budget carries across decoded chunks, including index buffers, avoiding redundant chunk-end animation frames. Shader readiness polling through `KHR_parallel_shader_compile` overlaps texture loading, two-worker decoding and bounded uploads. Query compile/link results only after completion; browsers without the extension retain synchronous validation. Keep the full readiness barrier: materials, scan textures, scene resources and shader programs must all settle before readiness or failure cleanup. Timeout, disposal and context loss cancel pending shader waits and release temporary stages; restoration creates fresh resources. Instance visibility metadata is prepared as decoded chunks arrive, and final readiness still validates every mesh buffer.

The scanned image layers use immutable RGBA8 storage and a shared staging texture. Each original gets a native-size upload and nearest-edge padding, with a yield between layers. A GPU fence lets scene preparation continue before the two framebuffers are validated and the mip chain is built. A restored context reapplies the entry URL when the interrupted load had yet to publish its first scene.

After resolving multisample color and depth into the post-processing textures, the renderer invalidates only the transient multisample attachments. The resolved textures, sample count, contact shading and reflection targets remain intact; the next scene pass clears depth and redraws the sky. This follows the [WebGL 2 framebuffer invalidation contract](https://registry.khronos.org/webgl/specs/2.0/#3.7.4).

The reflection pass also invalidates its depth renderbuffer after drawing. Reflection color stays valid for later sampling, while depth is cleared before every reflection redraw. Never invalidate the shadow depth texture or the resolved scene depth before its post-processing consumer.

Main and reflection passes draw the far-depth sky after opaque geometry and people, but before transparent panes. The unchanged `LEQUAL` depth test rejects sky samples already covered by opaque surfaces. Keep the sky depth writes disabled and the transparent ordering intact, including empty or entirely transparent scenes. `state.skyAfterOpaque = false` retains the former ordering for same-camera pixel comparisons; it does not change sky quality.

Reflection visibility uses the water sampling scissor as a conservative culling frustum, with an additional one-texel guard. Only the CPU culling planes change: raster projection, mesh data, materials and detail thresholds remain unchanged. The scissor participates in the reflection visibility cache key and is cleared after the reflection pass. Missing bounds retain the full frustum. `state.reflectionFrustum = false` retains full-frustum submission for same-camera comparisons; the scissor itself has a separate diagnostic switch.

Dedicated opaque routes for materials 0, 6 and 21 specialize the shared shader without changing texture sampling, derivative filtering, material formulas or instance order. Mixed-material and unsupported buckets retain their ordinary route. Keep shader readiness and cleanup lists aligned with every specialized program.

The bucket spatial index is built incrementally during idle time for Engine-owned geometry under an explicit epoch. Until it is ready, unsupported or uncertain data uses the existing ordered scan. External writes to raw instance arrays, compiled bounds, or bucket Map membership/order must call `invalidateBucketIndex()` before mutation, then refresh derived visibility data and caches before rendering; identity or Map size alone does not prove that an index is current. Public mutable Maps do not acquire an index implicitly.

Water-footprint culling derives conservative bounds from supported static horizontal surfaces without changing their geometry. Missing metadata, animation, mixed materials, unsupported transforms or ambiguous projection keep the existing conservative reflection path. Preserve ripple/filter margins, reflection target size, update cadence and transparent ordering.

The Resource Hotel garden includes several pool levels and two overflow sheets. For its dedicated water draw, project the complete three-dimensional mesh bound into the current reflected view. Expand it for ripple displacement and a raster guard, clamp the garden shader's sample coordinates to that window, and include its bilinear taps in the same occupancy mask as the planar water. This shared bound covers samples from thin overflow triangles under multisampling. A near-eye crossing, an unrecognized water draw or an unsupported scene state keeps the full fallback. Validate the final color and the resolved HDR image against a full reflection pass after clearing the reflection texture to different colors.

Prepared caches keep vertex, 16-bit index and 32-bit index streams in separate chunk groups so lossless byte shuffling remains aligned. Mesh and instance ordering stays intact. Unchanged glyph drawing inputs reuse a checksum-verified atlas during subsequent bakes.

Prepared-scene decoding interleaves instance-bearing chunks with mesh-only chunks, starting larger instance chunks early so CPU visibility preparation can overlap subsequent decoding and uploads. The manifest still creates buckets in their original order; decoded records are assigned by key, without reordering their bytes. Keep two workers, one pending decode per worker, checksum verification, local-file fallbacks and the existing seven-millisecond upload yield budget.

Visible instance records are gathered in consecutive spans using typed-array copies. A group skips per-instance checks only when its conservative bounds and minimum and maximum detail sizes prove every record passes or fails the unchanged thresholds; isolation, vegetation hiding and route filtering retain individual checks. Ambiguous groups use the existing tests. Gaps terminate a copy span, and buffer growth preserves earlier records and pending spans.

## Lossless startup packs

`node scripts/build-startup-codec.cjs` generates `app/data/startup-codec-v1.json` from the current baked scene. Approval pins the exact parent manifest, source and encoder hashes, each original input, compressed alternative and decoded raw checksum. A candidate must round-trip every raw byte and save at least five percent for its chunk. Run `npm run assets:pack`, then build the website. `scripts/scene_startup_packs.py` validates the explicit approval and writes deterministic packs of at most 32 MiB. It never discovers alternatives by scanning a directory. A new bake cannot inherit an approval for different inputs.

The integer transform uses modular differences, zigzag and byte planes; it does not quantize floating-point values or change vertex/index order. The SIMD inverse in `app/tools/scene-startup-delta.wat` imports the existing fixed 512 KiB transpose memory, with no extra memory or growth. Its embedded kernel and source hashes are tested together; typed-array and explicit little-endian DataView inverses remain fallbacks.

On supported HTTP loading, a BYOB byte reader writes directly into the final chunk allocation and re-adopts its transferred backing buffer. Keep exactly two workers, one decoding job per worker, the seven-millisecond upload budget and the complete readiness barrier. A missing first pack or unsupported transport selects the original chunk loader before decoding begins. A later pack failure remains terminal; do not add cross-job retries or HTTP-to-script recovery. Worker-local decode fallback keeps its existing boundary. Disposal aborts scene IO, rejects waiting jobs and terminates the workers; context restoration creates fresh ownership. `file://` uses original script-embedded gzip. Preserve all original assets and the official decoder license in the checksum-pinned archive.

## Optional codec and first-frame preparation contracts

The generated website separates the campus, architecture archive, scene manifest and pick descriptors into four data-only classic scripts, deferred in order before the application. This lets the browser compile data and application code independently. The application takes each value at its original initialization position and deletes the temporary staging object. Keep literal syntax, original numeric text, signed zero, member order and executable data adapters intact; wrapping these payloads in `JSON.parse` adds large string allocations. The release scene script stores repeated mesh and bucket field layouts once. It reconstructs those objects and their chunk references in their original order during script evaluation, before the viewer starts. The full source manifests remain the cache authorities, and startup still waits for every scene and rendering resource. Include all data scripts in release hashes and total script-byte accounting. The geometry-page table captures matching keys, mesh hashes and vertex counts from the preloaded scene before viewer initialization. Changed or missing meshes keep their original page guards for later scene loads.

The optional scene codec is admitted only through an explicitly approved sidecar tied to the exact baked manifest and source hash. Select `gzip-meshopt-attributes-v1` only when its compressed bytes are strictly smaller; equal or larger alternatives keep the original representation. The reviewed 94-chunk candidate selects 36 alternatives (30 vertex and six index chunks); all 94 original gzip files and script fallbacks remain available, and all 11 instance chunks retain their original transport. These counts describe that candidate, not constants for future scenes. Admission retains original raw-byte SHA checks and generation's full-byte proof, without changing mesh/instance order, padding, atlas pixels or scene quality.

Keep exactly two scene workers and one pending job per worker. Within one worker message, try the modern representation and, on failure, retry the same chunk through legacy at most once; publish exactly one verified result. A legacy failure remains terminal. Do not add a worker pool, cross-job retry or HTTP-to-script recovery policy. Local `file://` loading uses the original script-embedded gzip. The official decoder and its MIT notice are real local package files; there is no remote decoder bootstrap. Preserve existing disposal and context-restoration behavior.

Feed the compressed byte view directly into the native gzip stream and keep it immutable until decompression completes. Preserve gzip error handling, decoded length checks, raw-byte checksums and the existing fallback boundaries. Worker VM tests must provide the same stream globals as the browser.

For the registered scene, a normal build regenerates missing meshopt files offline from the baked chunks. `app/data/scene-meshopt-v1.json` binds the scene source, raw and extended manifests, generator and approval sidecar. Run `python3 app/build.py` after restoring the project assets. The same approval also permits recovery of missing optional payloads in a matching extended cache. Other scene sources require their own reviewed sidecar and retain the original transport until one is imported.

To prepare a sidecar for a fresh bake, run the following from the repository root with a new output directory. The generator uses the pinned upstream build tools in `scripts/vendor/meshoptimizer-1.3`, reconstructs each ordered raw buffer, and decodes every candidate for a full byte comparison. The encoder remains a build dependency.

```sh
node scripts/build-meshopt-sidecar.cjs \
  --scene app/assets/runtime-v46/scene \
  --encoder scripts/vendor/meshoptimizer-1.3/meshopt_encoder.mjs \
  --decoder scripts/vendor/meshoptimizer-1.3/meshopt_decoder.mjs \
  --license scripts/vendor/meshoptimizer-1.3/LICENSE.md \
  --out ./meshopt-sidecar
```

Review the generated sidecar, payload checksums and receipts. Pass its approved SHA-256 and path to `python3 app/build.py --codec-sidecar=./meshopt-sidecar/sidecar.json --codec-sidecar-sha256=APPROVED_SHA256` for the matching fresh bake. Register the resulting extended manifest before binding the startup-delta approval to it.

Sidecar import must reject a mismatched parent manifest, source package, asset checksum or resource path before accepting metadata. Build projection keeps optional codec fields while removing only the existing bucket audit hashes. Build and archive dependency lists come from the explicit manifest, never a directory scan. A newly baked manifest without the extension loads legacy even if unused modern files remain on disk; an old sidecar cannot be imported into a different bake. Unchanged-input cache reuse may retain an already valid extension. Include both transports, decoder and license in archive restoration checks. Smaller selected network payload does not imply smaller distribution: this candidate adds 34,728,843 bytes of alternative payloads, decoder and notice before metadata, while keeping all legacy files.

Initial visibility preparation is CPU-only work split across idle callbacks. Its time budget is checked between work units and is not a hard per-callback deadline. It reuses the normal visibility/ordered-instance-stream generator for the main and shadow views, with copied camera and mutable state inputs; it does not generate a second culling algorithm. Adopt a prepared plan only when the complete view/state key, viewport and engine generation match exactly. Discard stale or unfinished work and use the ordinary path; mutations, recompilation, disposal and context loss must not leave an adoptable old plan. Real rendering remains the only owner of VAO creation, GL uploads and draw submission. No additional GL work, reduced detail, lower resolutions, shortened draw distance or altered shadow/reflection/antialiasing settings are permitted. Functional and pixel checks do not replace the formal startup, memory and frame-time comparison.

Early reflection preparation uses the same ordered CPU stream generator after every required water resource has been successfully published. Its snapshot includes both camera matrices, water level, reflection target and culling switches. A changed publication, resource identity or input discards the reflection plan without invalidating a still-valid main/shadow plan. The first actual render stops queued preparation, adopts only exact matches and releases retained CPU arrays; it remains the sole owner of GL uploads and submission.

## Sharing models with PKU-GTA

PKU-3D owns the campus scene. PKU-GTA imports a built snapshot, including the terrain, building and landmark meshes, roads, trees, instance placement, textures and walking surfaces. The game rebuilds its distant scenery from that snapshot. Its vehicles, flight controls and scenery outside the campus are game assets.

PKU-GTA owns the character originals. PKU-3D's actor bake reads the same GLBs and level-of-detail indices from the game's `art/actors` directory. The generated data records the source commit and file hashes. Third-person walking uses the game protagonist and backpack. Ordinary pedestrians take their model and wardrobe from the same route ID as in the game. The campus renderer retargets the original walking clips onto eleven joint groups and grounds the feet on the local path. Geometry, diffuse textures and walking clips can be updated from these originals while each application retains its own lighting, movement controls and terrain contacts.

In adjacent `pku/` and `pku-gta/` checkouts, completing the normal PKU-3D build also imports the current campus, updates derived game scenery when needed, builds the game site and checks both copies. Building the game also checks the adjacent upstream build. If installing a staged campus by swapping its completed `dist/`, run `python3 scripts/campus.py build /path/to/PKU-3D` in the game checkout as the final installation step. This command also supports other directory layouts. Standalone game builds use the committed campus snapshot and validate their character originals against that build. From PKU-3D run `python3 scripts/verify_shared_campus.py /path/to/PKU-GTA` to compare the full imported file inventory, its lock, the game scenery indices and the character originals. Use `--json` for the complete list of differences.

## Release

Keep `VERSION`, package metadata and displayed version information in sync. Build the scene when needed, then run `npm run assets:pack` and attach the archive to the matching GitHub release.

Separate maintenance releases from renderer changes. A version-only runtime edit can be verified by comparing generated files with the preceding release while accounting for the exact version strings, content-derived bundle name and build metadata. Verify the packaged assets and a clean source build as well. This check does not certify an experimental renderer or replace its visual, lifecycle and performance gates. Release notes must distinguish newly measured results from retained historical evidence.

Run `npm run deploy` to build and push the generated website to `gh-pages`. GitHub Pages publishes that branch at `https://sldyns.github.io/PKU-3D/`. The `main` branch contains the editable source; `gh-pages` contains only the generated website. Publishing requires Git push access to this repository.

The publisher uses a blob-filtered clone without checking out the old generated site, disables lazy fetching and rename detection, and pushes with bounded packing through an ordinary fast-forward. It uses filesystem copy-on-write where supported, with ordinary copies as a portable fallback. It still stages the complete generated tree, so files removed from the build are removed from the published site. The local partial-clone fixture covers updates, removals and unchanged repeat publication.

## Local reference material

Development photographs, videos and research records are excluded from Git and release packages. In a maintainer workspace that already has these files, `npm run dev:references` serves the local source; add `?dev=1` to display building references. This mode is restricted to local hosts and is unavailable on GitHub Pages.
反射通道可根据可见水面在反射投影中的保守包围范围设置 scissor，避免绘制不会被水面采样的区域。预建网格只增加静态水面的局部包围盒元数据，顶点、实例与压缩块保持原样。边界包含最大波纹采样偏移和双线性过滤余量；穿过视点平面、混合材质、动画水面或缺少边界元数据时回退到完整反射。反射尺寸、更新频率、阴影和抗锯齿保持不变，`state.reflectionScissor=false` 可用于同视角对照。

## Model status and audits

See [campus building and sports details](development/campus-details.md) for research-building entrances, dormitory canopies and basement access, the union building, Resource Hotel, Qiu roof and East sports field.

See [campus perimeter](development/perimeter.md) for the wall, street frontage and entrance distinctions, source views and remaining boundary gaps.

See [model status and reference gaps](development/model-status.md) for the delivered scope, named unresolved details and deferred objects. Partial repairs are not whole-building acceptance. Chronological research notes and machine-specific performance records remain in the local evidence archive.

Run `npm run audit:entrances` to compare actual baked building dispatch with the architecture inventory. It checks the scene source hash and rejects stale caches or duplicate IDs. Renderer presence does not establish entrance fidelity; photographic registration and visual inspection remain separate requirements.

For a source adapter that scales an existing entrance below its low-geometry cutoff, `retainLowKeys` can preserve explicitly named original threshold or stair records. It bypasses only that height filter: footprint bounds, clipping, transforms and all other records keep their usual path. Scope the key list to the affected source call; never disable filtering or clipping for an entire campus group to recover two entrance parts.

A building may declare `backObservation46` for a registered rear entrance, using the same validated target, bounds, yaw and elevation as `frontObservation46`. Only the rear button uses it; front, side, roof and isolated whole-building views retain their own framing. Invalid or incomplete metadata falls back to the ordinary full-building rear view. Check the approach, surrounding occlusion and actual mobile panel when adding an entrance target.

Consecutive subdivisions of one original fence segment may reuse an identical endpoint post. Reuse requires the same geometry object and key, contiguous endpoints, and bit-identical complete Float32 instance records. Different paths, corners, materials, metadata and transforms remain separate. This is scene-generation deduplication; it does not change visibility thresholds, fence openings or runtime draw ordering.

Static shared pages retain independent logical meshes and merge only contiguous visible opaque geometry with identical instance bytes and shader routes. Changed geometry or unsupported layouts fall back to ordinary uploads and draws. The portable regression is `app/tests/shared-pages208.test.cjs`; its small historical fixture must not be automatically updated after a failure. `app/tools/update-shared-pages208-fixture.cjs` defaults to a read-only check; reviewed fixture updates use `--write`. Runtime Engine changes use the cached build and still require rendered, offline, context recovery and unchanged performance checks.

Runtime-only layers can use `<script data-runtime-only src="…"></script>`. The ordinary development page loads them in place, and the release build bundles them in the same order. They are excluded from both static scene input selectors. Use this marker only for dynamic layers that own their buffers; static geometry and atlas edits still require a scene rebuild.

## Campus surface and crown fits

The production build consumes the compact fits in `app/data/site-survey.json`, `app/data/crown-shapes.json` and `app/data/facade-finishes.json`. Both the prepared package and the procedural scene build use the same geometry and owner IDs. The optional offline derivations take the effective campus export containing its features, local frame, fences and trees. The native scene directory contains its manifest and gzip chunks.

* `derive-site-survey.py CAMPUS ORTHOPHOTO EXTENT OUTPUT` verifies the source image, samples inset roof interiors and clips the mapped sidewalk and stair features.
* `derive-crown-shapes.py HEIGHT_WINDOW CAMPUS NATIVE_SCENE SITE_SURVEY OUTPUT` verifies the source height raster and registers the axes of identifiable crowns. Unresolved directions retain the previous width.
* `bake-facade-environment.py CAMPUS NATIVE_SCENE FACADE_FINISHES OUTPUT` traces 32 azimuths at heights of 2, 11 and 27 metres. It uses the prepared scene's verified opaque material records to colour building obstructions. Pass the rebuilt `relief-effective.json` as `NATIVE_SCENE` to include site geometry and its fitted material records. The release includes the baked image in both network and offline paths.

Run these tools with NumPy, Pillow, rasterio, pyproj and Shapely available. Run `npm run build:scene` after changing scene inputs. The colour runs apply after the two decode workers verify the source bytes, before the existing bounded publication step. Picking IDs, mesh positions and material categories retain their pre-paint values.

## Ground, crossings and tree structure

The dry-ground observations in `campus-laser-controls.json` include the original ATL03 beam, photon row range, geoid, surface offset and fit or check role. The Hall and Tianyuan fits displace the existing triangles locally. Building pads, water and sports slabs constrain the transition. Compare the held-out samples with the highest drawn paving or lawn triangle at each station. A query of the bare terrain omits the 0.205 m Hall paving and 0.08 m lawn surface.

On Shaoyuan Road, compare the northern fit station with the road wearing course and the southern station with the adjoining western verge. Report separately the intermediate segment from the same track and the two later tracks west of the road. The connected Shaoyuan building pads share one vertical displacement. Their absolute elevations are inferred from the adjoining ground.

Long unanchored fence elements take a grade from both end supports. Each short coping stone uses its parent masonry span in both the prepared and procedural scene. The lower New Sun landing, side steps and green floor publish their own walkable faces. The flower box participates in collision while its foliage remains decorative.

The campus metre frame uses a constrained triangular height field in `app/data/campus-relief.json`. Fitted elevations are stored in centimetres. At the edge of the Hall and Tianyuan surveys, split the inherited triangles along the boundary of the bilinear correction, including any holes. New vertices on those edges retain the fractional height of the original plane so the surrounding slopes keep their grade. The frozen survey in `app/tools/sources/campus-relief-survey.json.gz` preserves the 934 source features and 1,400 tree locations used to screen terrain observations. The campus map used for display has a different tree inventory. `app/tools/derive-ground-faces.py` recovers the planar footprint and openings of the four overlapping source ground layers from the original prepared scene. Use NumPy, SciPy, rasterio and Shapely 2.1 or newer with GEOS 3.10 or newer for these offline derivations.

To reproduce the stored field, point `DEM_DIR` at the two original Copernicus GLO-30 tiles named in the tool and compare the generated JSON byte for byte. The generator checks both tile digests.

```sh
python3 app/tools/derive-campus-relief.py app/tools/sources/campus-relief-survey.json.gz "$DEM_DIR" /tmp/campus-relief-check.json
cmp app/data/campus-relief.json /tmp/campus-relief-check.json
```

Rebuild the Yiyuan millimetre grid from the eight registered fit photons and compare every node with the recorded field.

```sh
python3 app/tools/derive-yiyuan-road-field.py app/data/campus.json app/data/yiyuan-road-survey.json
```

To verify the eight fitted and nine held-out photons against the four archived classified products, pass their directory to the source verifier.

```sh
python3 app/tools/verify-campus-laser.py --yiyuan-products "$CLASSIFIED_PHOTON_DIR"
```

The athletics fit reads the retained ATL03 segment medians and the offsets of the actual rendered playing surfaces. The athletics pad extends 9 m before a 72 m transition into the regional terrain. Unmeasured neighboring surfaces use their existing relative levels. Weiming Lake uses the median of per-beam medians from the latest screened open-water date. The island and an 8 m shoreline band share the shift, with a 56 m fitted transition inland. The other mapped ponds retain their individual model levels. The athletics patch joins existing three-dimensional edges. The lake fit adds shared edge and interior points only where the original faces need more resolution. At four-metre grid posts the incremental displacement is fitted within 4 cm. Walking caches the ordered candidate faces for the current four-metre cell. The East Field, climbing terrace and Second Gym tennis courts use three local platform levels. The training pad follows its rendered orthophoto outline. The wall and its mat share the height of the training platform. The broader climbing apron follows the terrain down to the lakeside path. Along the passage between the First Gym and the East Field, interpolate the two pad levels by distance to their vector edges. Fitting this crossfall on the terrain triangles avoids a repeating dip where the skewed frontage crosses raster columns. The adjoining dry ground blends back over 40 m and the inner 8 m of the shoreline remains protected. Four of the eight additional segments are held out. The walking index includes the actual turf strips, court surfaces and both climbing mats. To check the retained segments against the original ATL03 HDF5 files, run `python app/tools/verify-campus-laser.py <ATL03-directory>` with NumPy and h5py. The source ledger includes zero-based photon row ranges, confidence and spread limits. Walking, match shadow receivers, athletes and balls share the static court heights. [Laser control points](../app/data/campus-laser-controls.json)

The scene bake clips roads and ground on the stored triangle edges and lifts building pads as rigid structures. Stair treads stay horizontal. Bridge walking uses the actual rendered top faces. Rebuild with `npm run build:scene`. Bake the campus shelter image from the matching live renderer and pass `--relief app/data/campus-relief.json` to the facade-environment tool. Tree wood, seasonal foliage and shadows share species assignments in the native and procedural renderers. Superseded mesh resources are removed from the active catalogue after resolving every quality level. Retained ranges are verified against their original hashes.

Run `python3 app/tools/bake-canopy-coverage.py` after changing the leaf or willow-spray equations. The lossless coverage map supplies the same shapes to the colour, reflection, shadow and pick passes. Very close leaf cards use the analytic outline. The procedural ground footprints load on demand when the scene is rebuilt in the browser. The scan texture loader uploads the native photographs and extends their borders on the GPU before generating mipmaps.

The prepared renderer shares vertex and index storage for contiguous single-instance ground surfaces. Each new page contains at most 96 adjacent meshes and each buffer is limited to 512 KiB. LOD targets, shared meshes and independently culled ranges keep their own storage. Ordinary material selection and the ordered, visible instance stream continue to determine which adjacent draws can be combined.

HTTP startup may store the 28-word instance records and 5-word spatial records by column inside their existing chunks. The pack builder independently reconstructs the input bytes and only selects an encoding that saves at least five percent. The decoder uses the existing bucket spans, restores the original order and checks the original raw SHA before publication. A rejected stream retries the independent legacy chunk. File-origin loading uses the existing offline chunks.

The Science Building No. 3 east forecourt follows the campus terrain, with its finished surface shared by the renderer and the walker. Rebuild the entrance lettering with `python3 app/tools/bake-entrance-lettering.py <MaShanZheng-Regular.ttf> app/data/science3-east-lettering.json`. The tool verifies the source font hash and preserves character openings when triangulating. The source builder loads the outlines on demand.

The New Sun tablet outlines can be regenerated with `python3 app/tools/bake-new-sun-inscription.py <tablet-photo.jpg> app/data/new-sun-inscription.json`. For the west-bank lake stone, decode photograph 11 from the 16 November 2026 walk to an upright 2000 × 2668 RGB PNG, then run `python3 app/tools/bake-weiming-stone.py <stone-photo.png> app/data/weiming-stone-face.json`. Both registrations use the full image dimensions. [Field photographs](SOURCES.md#new-sun-student-center-tablet-and-east-entrance) · [West-bank reference](SOURCES.md#weiming-stone-on-the-west-bank)

The walking bake indexes the upward-facing triangles of bridges, the island approaches, pavilion treads, finished paving and the road ribbons on the two older sculpted landforms. A separate set of crossing faces controls passage over rendered water, including the channel cut through the island. Floor triangles are packed in 32 m tiles. A floor query decodes only the tile containing the point and builds its four-metre search cells. Tiles include all intersecting triangle bounds, with independent crossing, paving, courtyard and open-water ranges. Courtyard membership is available before decoding. These data ship with the offline viewer.

The Yannan Garden fieldstones retain the original ordered triangles on both sides of the graded wall. Area-weighted normals and a crown-to-rim UV are shared only within each stone, so the native mesh encoder can reuse its rim vertices. The walker uses the mortar body and coping for contact. The relief baker groups those faces and the Yannan Road seats into local obstacle regions. The query bounds include the complete triangles and the camera clearance. Road paving and its guide strip use the same graded triangles for drawing and walking.

The island and Xiaojing soil draw meshes share coincident corners across authored UV seams. The island court adds the local TIN displacement relative to its lake datum and transforms normals by the grade. Triangle order is preserved. The scene manifest stores default UV words and little-endian overrides under `authoredUV`. For graded geometry, `authoredUV.grade` also names a checksummed gzip file of little-endian word-index deltas and XOR masks. The builder reapplies both sources and verifies the complete original SHA-256. The archive is shipped separately from the startup packs.
