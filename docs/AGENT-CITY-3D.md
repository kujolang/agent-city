# Agent City 3D
## Review and build plan

**Keep Agent City at its existing address. Give Agent City 3D its own full-page entry.** Share the local runtime and evidence. Make the project itself the place where you watch the agents work.

For the first walkthrough, build **Switchyard**, a miniature rail terminal spanning a ravine. One agent designs the west span, another builds the east approach and station against the same connection spec. A reviewer checks the junction. When both rails actually meet and the route check passes, a little brass tram makes the crossing. You can click either half and see who made it, which version you're seeing and what passed. That crossing gives the audience a way to judge the work without reading a log.

The name and scene are proposals. The separate experience, visible assembly, real collaboration and finished walkthrough are requirements. Send this entire file to the implementing agent. The execution prompt follows the review.

### What the reference gets right

[JuliaScript’s Silk post and both videos](https://x.com/JuliaScript/status/2138356907026837789) describe multiple agents working on one scene at 4× speed, with the human interface separate from execution. Times below refer to the posted clips.

| Moment | What is visible | Direction for Agent City 3D |
|---|---|---|
| First clip, 0–7s | An empty grid becomes water, quay, boats and a cluster of roofs. A large part of the base is still bare. | Establish the footprint immediately. Leave the gap visible so people can predict what needs building. |
| 7–20s | Boats and street detail appear while a central clock tower and fountain anchor the square. Small named building tags sit near the work. | Keep one stable three-quarter view. Put attribution at the part receiving work. Several sites can change without cutting away. |
| 20–33s | The right side fills in and small details complete the street. | Give every contribution a persistent silhouette. Alternate large structural changes with smaller readable fittings. |
| 33–54s | The view moves close to the waterfront and then looks down on the fountain. | Let people inspect the same scene from several distances. Save cinematic moves for explicit focus or playback. |
| Second clip, 0–9s, 11–20s, 22–25s | A close sailboat pass, storefronts, overhead harbor, tower and a wide reveal of the whole miniature. | Make the final beauty pass a separate beat after proof of construction. Use real scene cameras, matte materials and directional shadows. |

The useful distinction is between **watching authorship** and **seeing the result**. A finished flythrough alone loses the first half. Silk also discusses editing. Start with observation and existing mission controls. A modeling suite would add another source of changes that must be attributed.

### What already works

Reviewed [kujolang/agent-city at 003c17d](https://github.com/kujolang/agent-city/tree/003c17ddf10d77a0af3985513cbe59f543453fda), including the [recorded mission evidence](https://github.com/kujolang/agent-city/blob/003c17ddf10d77a0af3985513cbe59f543453fda/evidence/reviewed-release-tool/README.md) and [full-page capture](https://github.com/kujolang/agent-city/blob/003c17ddf10d77a0af3985513cbe59f543453fda/evidence/reviewed-release-tool/repaired/completed-full-page.png). The existing 256×240 pixel world sits between roster and inspector, above conversation and command. The reviewed release-notes run already connects distinct author and reviewer instances to checks, Workcell execution and an export. That is a strong integration test. It doesn't demonstrate two simultaneous builders.

| Existing source, relative to repository root | Reuse decision |
|---|---|
| [Workflow support](https://github.com/kujolang/agent-city/blob/003c17ddf10d77a0af3985513cbe59f543453fda/docs/workflow-support.md), apps/runner, integrations/kujo/mission.kujo, bridge.ts and workcell.ts | Keep provider setup, role eligibility, permissions, bounded inputs, separate review, named outputs and receipts. Compose small independent jobs through supported admission. Keep the renderer out of execution. |
| packages/protocol/event.schema.json and generated.ts | Keep CityEvent v1 validation and evidence identifiers. Operation start, finish and failure carry a capability, attempt and optional metadata. A successful artifact.created may identify only a saved output. No mesh or percentage is implied. |
| apps/gateway/main.ts, journal.ts, feed.ts, normalize.ts | Reuse ordered journal, source health, snapshot, cursor, SSE and archive. Snapshot recent contains at most 200 rows. Reconstructing a whole build from that tail will silently lose earlier pieces. |
| packages/world-core/index.ts and replay.ts | Retain initialTruth, reduceTruth/reduceMany and replay checks. Leave plan, advance, stationFor, routes, walkers and the Pixi renderer with the original. The core imports a compiled map, so measure the shared import before splitting it. |
| apps/web/main.ts, missions.ts, archive.ts, mission-artifact.ts, playback.ts | Extract the connection lifecycle behind tests. Share mission selection, approved artifact access and read-only replay. replaySchedule compresses long observation gaps. Label compressed playback accurately. |
| apps/web/game-view.ts, style.css, recording.ts | Give 3D independent layout and capture. The existing recorder selects a game canvas, omits DOM overlays and caps capture at five minutes or 64 MiB. Reuse safe recording practices, not that selector. |

### The critical design choice

**Ordinary missions** get an evidence model. A report may be a folio on a drafting table, with a source tab, authored pages, review annotations and check seals. Label this mode “Work model”. Clicking a page opens the authorized output. Never imply that an agent generated the illustrative mesh or a file for every tool call.

**Scene-building missions** get a real model. Each author returns a small declarative part manifest. The app validates and assembles exactly those parts. The recorded artifact determines dimensions, placement and materials. Change an accepted span length in a test and the visible end of the rail must move. This is the mode to film.

Build the first vertical slice with one saved real mission, one inspectable object and a reconnect. Then prove two independent authored parts can be validated and joined before investing in polish. The highest uncertainty is incremental artifact availability and supported concurrency. If outputs arrive only at completion, use smaller jobs. Never stretch a final file into a fictional live build.

---

## Implementation mega prompt

You own delivery of **Agent City 3D** in kujolang/agent-city. Read the review above as your brief. Implement, exercise, film and document the product. Continue through the finished video. A plan, a mock, a scripted animation or a set of recording instructions alone is incomplete.

### 1 · Establish the baseline and protect the original

Start on a new branch from current main. Read repository instructions, compare against 003c17d and record any changes to the seams above. Use the pinned runtime requirements, install with npm ci, run npm run verify and capture the original page, mission, inspector, replay and recorder behavior. Keep unrelated work intact. Check model availability and local execution permissions early. Use approved local fixtures during development.

Keep / and the existing launch command, name, saves, pixel art and default behavior. Add an unobtrusive “Open Agent City 3D” link and a reciprocal “Agent City · Original” link. Give 3D a direct, refreshable /3d/ entry, own title, preference namespace and launch shortcut. Carry only an authorized opaque mission selection across views. Opening or switching views must never start work. Share the gateway and runtime. A second server, duplicate provider config and forked event schema are unnecessary.

Use a separate Vite HTML entry under apps/web/3d/ and isolated CSS. Wire both inputs in apps/web/vite.config.ts. Test direct navigation in dev, production build and packaged local launch. Inspect apps/web/file-boundary.ts and packaging allowlists. Allow only necessary new browser source directories. Keep runtime data private. Load Three.js and controls only from the new entry, pin compatible versions and commit the lockfile. Verify the original network trace loads no Three.js and the 3D entry initializes no Pixi stage.

### 2 · Make truth independent of the camera

Extract a renderer-neutral feed client from apps/web/main.ts with subscriptions and explicit disposal. Preserve /api/world/snapshot, epoch, cursor, sourceHealth, validated world messages from /api/world/events?after=…, reset handling, stale detection, aborts and generation guards. Keep read-only archive sessions isolated. Prove existing behavior before redirecting the original page to the client.

Add packages/build-core for pure projection and packages/renderer-three for scene, controls, picking and disposal. Extend scripts/boundaries.ts to enforce purity for the new core. Keep DOM, random numbers, wall time, network and Three.js outside it. Use a stable build ID with explicit mission/run membership. Preserve source, run/task namespaces, instance, operation ID, attempt, event IDs, order, completeness and evidence links. Never join on display names, timing or the currently selected agent.

Define a versioned BuildState with parts by stable ID, agent contributions, dependencies, accepted revisions, active operations, checks, source health and last applied cursor. Derive an ordered scene diff. Animation consumes the diff without mutating evidence. Persist the projection inputs needed for archive and refresh. If the existing snapshot cannot recover them, add a bounded read-only build snapshot at an explicit journal watermark plus validated deltas after it. Keep v1 compatible. Handle late join, events during load, duplicate deliveries, expired cursors, epoch changes and reset without replaying construction on every reconnect. Use /api/world/history only with a valid cursor and page through its 200-row limit. Show incomplete coverage if history is missing.

| Observation | Visible consequence |
|---|---|
| Assigned job or operation.started | Named builder at its work surface, outline of the assigned footprint, precise verb. Unknown geometry stays outlined. |
| rag.query, mcp.call or tool.execute | Show a referenced measurement, document tab or tool action only for the observed capability. No invented file change. |
| Successful artifact.created with an authorized, validated revision | Seat that revision on its anchors. Distinguish received, validated and accepted. Keep prior versions inspectable. |
| agent.handoff or relationship.message | Show a brief transfer at the shared part when the target is known. A message alone never means approval. |
| Reviewer result, evaluation.run, execution.run or workcell.execute | Show the actual verdict and scope separately. Completion of the review process does not imply approval. |
| Failure, cancellation, retry, missing data or stale feed | Mark the affected part, retain the last good revision, show attempt and reason when available. Stop active effects on stale data. Resume from evidence. |

Add tests for a late failed attempt arriving after a successful retry, identical role names, unrelated retained missions, partial events and missing targets. Compare normalized live, refreshed and replayed state at the same watermark. Export a diagnostic digest and counts for the proof.

### 3 · Build Switchyard from real contributions

Create a small controller-side build recipe using existing authorized mission mechanisms. First verify the runner’s concurrency limits. Use two eligible author instances for independent jobs where supported, a distinct reviewer and deterministic checks. Persist parent build ID, child mission IDs, assignment, dependencies and artifact receipts. If jobs must serialize, implement explicit handoffs and show the real order. Never bypass admission or depict overlap that did not happen.

Give both authors the same units, axes, palette and interface. For example, Y is up, the track runs along X, and both rails meet at X=0, Y=2, Z=±0.5. Reserve disjoint bounds on each side. Supply a bare plinth, camera and terrain as labeled environment. Agents supply the bridge, supports, rails, platform and station. Split into independently deliverable foundations, spans and fittings so structural changes arrive throughout the run. Give the reviewer both immutable outputs and the joint contract. Route a real correction to the responsible author if needed.

Use a versioned, data-only schema. A minimal example of one proposed piece follows. Bind author and receipt on the trusted side, outside model output.

```json
{
  "schema": "switchyard.part.v1",
  "partId": "west.rail.front",
  "revision": 1,
  "dependsOn": ["west.deck"],
  "primitives": [
    {"shape":"box","center":[-2,2,0.5],"size":[4,0.1,0.1],"material":"brass"}
  ],
  "ports": [{"id":"join.front","position":[0,2,0.5]}]
}
```

Validate finite bounded coordinates, positive dimensions, allowed shapes and materials, ownership, unique IDs, revision order, references, cycles, size and primitive limits. Reject executable content, URLs, arbitrary paths and unknown fields. Resolve only approved outputs through trusted artifact access. Keep raw prompts, secrets and host paths out of the browser scene and exports. Store immutable validated payloads by digest with evidence references for offline replay. Do not depend on mutable latest files.

Check both tracks against actual geometry, including gauge, end alignment within 0.01 scene units, continuity and tram clearance. Test a mismatched port that falsely claims perfect alignment. Run the crossing only for the exact checked revisions after required review and checks pass. Invalidate approval on revision change. Label the tram as a visualization of the passed route check. It cannot certify the build. Export the assembled manifest and a reproducible validation report. Verify them after reopening.

### 4 · Direct the experience

Fill the viewport with the scene using 100dvh and responsive sizing. A slim top overlay holds build selection, connection state and mode. Collapse the roster into a small keyed legend. Put playback, fit, follow and camera reset along the bottom. Open details in an optional drawer or mobile sheet. Keep at least 80% of the desktop viewport unobstructed with panels closed. No page scrolling to see the build. Provide a mission launcher using existing controls or a linked return to Mission Command with selection preserved.

Use a cutaway stone base, deep green gorge, ivory enamel station, oxide-red trusses and brass fasteners. Set an elevated three-quarter camera so the missing join reads against open air. Use real depth, bevels, soft contact shadows and modest ambient light. Give each agent a small original mechanical builder with distinct silhouette, name and tool. Show calipers at a joint, a clamp holding a girder, a reviewer tracing the seam. Anchor movement to the affected part. Keep both work fronts visible. Use brief settling motions on receipt, never a timer-driven completion sequence. Idle means idle.

Support orbit, pan, zoom, keyboard fit/reset, touch, part picking, agent focus and opt-in follow. Manual input cancels follow. Prevent label collisions and provide a keyboard-accessible activity list with equivalent evidence, text status, reduced motion and a usable fallback when WebGL is unavailable. Cap pixel ratio, instance repeats, dispose replaced resources, pause hidden rendering and recover from context loss. Keep truth current through bursts, coalescing visual effects only.

### 5 · Prove the product before filming

- Run npm run verify and relevant existing browser, mission and bundle proofs. Add automated 3D unit and Playwright coverage with documented commands. Check both entries at 1440×900, 1920×1080 and 390×844. Test switching, refresh, lost connection, archive isolation, keyboard access and original recording.
- Exercise a run exceeding 200 events, simultaneous independent contributions, invalid manifests, rejected revisions, identical replay digests and a replay with provider/tool invocation counts of zero. Use clearly labeled fixtures for negative cases.
- On named hardware report frame times, memory trend and event-to-visible latency. Target p95 frame time under 33 ms at 1080p with four active builders and 500 parts, and p95 under 500 ms from validated browser receipt to first visible response. Check ten replay/reset cycles for resource growth. Document misses and reduce rendering cost before dropping detail.
- Run a fresh authorized collaboration. Inspect its manifest, check report, author IDs, actual reviewer decision, handoff evidence and final exported result. Compare a picked component to its source coordinates. Keep a clean recording profile. Never publish private run material.

### 6 · Deliver the walkthrough video

Record the working product at 1920×1080, 30 fps or better. Capture the scene and approved HTML overlays together using a dedicated capture layout or browser recording. Verify labels survive the capture. Keep an uncut source of the real run and a polished 60–90 second H.264 MP4, yuv420p with fast start, poster, captions and shot-to-event log. Use original footage. Keep the edit understandable muted. No reference footage or music is needed.

| Edit target | Picture and proof |
|---|---|
| 0–6s | Open on the visible gap and both assigned names. Caption “Two builders. One crossing.” Briefly establish the original and 3D entries. |
| 6–22s | Stay wide through the first actual deliveries. Show the supports seating on opposite banks and the different owners. |
| 22–39s | Follow one rail into place. Pick it, show its author and revision, then pull back to show the second contribution. |
| 39–54s | Show the handoff and reviewer inspecting the junction. Include a correction only if it happened. Otherwise show the actual geometry check and verdict. |
| 54–67s | Show the accepted revision pair, real check result and first crossing in one readable shot. |
| 67–80s | Glide at rail height past the station, rise to the wide miniature, then reveal the exported build and replay control. Hold the completed scene. |

Adapt timing to the actual run. Keep a continuous real-time section showing a visible change and its evidence. Mark “Live”, “Recorded run · 4×”, “Replay · gaps shortened” or “Final scene” as appropriate. Preserve event order. Do not label gap compression as uniform speed. Log source time, edit time, run/event IDs and any cuts. Record the beauty pass from the same accepted model. Check metadata with ffprobe, decode the whole export, watch it end to end, check captions, contrast, cropping, pacing and privacy. Supply reproducible capture and encode commands.

### Definition of done

Deliver both working entry points, tests, setup and launch instructions, example recipe, sanitized evidence, export and playable video with paths. Commit in small coherent changes and push the feature branch. Keep large raw recordings outside Git. Document what actually ran, measured limits and anything blocked. If live model access, permissions or rendering fail, complete all independent work and identify the precise missing prerequisite. Leave the live proof and film explicitly open until real footage exists.
