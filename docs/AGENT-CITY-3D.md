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

Reviewed [kujolang/agent-city at 003c17d](https://github.com/kujolang/agent-city/tree/003c17ddf10d77a0af3985513cbe59f543453fda), including the [recorded mission evidence](../evidence/reviewed-release-tool/README.md) and [full-page capture](../evidence/reviewed-release-tool/repaired/completed-full-page.png). The existing 256×240 pixel world sits between roster and inspector, above conversation and command. The reviewed release-notes run already connects distinct author and reviewer instances to checks, Workcell execution and an export. That is a strong integration test. It doesn't demonstrate two simultaneous builders.

| Existing source, relative to repository root | Reuse decision |
|---|---|
| [Workflow support](workflow-support.md), apps/runner, integrations/kujo/mission.kujo, bridge.ts and workcell.ts | Keep provider setup, role eligibility, permissions, bounded inputs, separate review, named outputs and receipts. Compose small independent jobs through supported admission. Keep the renderer out of execution. |
| packages/protocol/event.schema.json and generated.ts | Keep CityEvent v1 validation and evidence identifiers. Operation start, finish and failure carry a capability, attempt and optional metadata. A successful artifact.created may identify only a saved output. No mesh or percentage is implied. |
| apps/gateway/main.ts, journal.ts, feed.ts, normalize.ts | Reuse ordered journal, source health, snapshot, cursor, SSE and archive. Snapshot recent contains at most 200 rows. Reconstructing a whole build from that tail will silently lose earlier pieces. |
| packages/world-core/index.ts and replay.ts | Retain initialTruth, reduceTruth/reduceMany and replay checks. Leave plan, advance, stationFor, routes, walkers and the Pixi renderer with the original. The core imports a compiled map, so measure the shared import before splitting it. |
| apps/web/main.ts, missions.ts, archive.ts, mission-artifact.ts, playback.ts | Extract the connection lifecycle behind tests. Share mission selection, approved artifact access and read-only replay. replaySchedule compresses long observation gaps. Label compressed playback accurately. |
| apps/web/game-view.ts, style.css, recording.ts | Give 3D independent layout and capture. The existing recorder selects a game canvas, omits DOM overlays and caps capture at five minutes or 64 MiB. Reuse safe recording practices, not that selector. |

### The critical design choice

**Ordinary missions** get an evidence model. A report may be a folio on a drafting table, with a source tab, authored pages, review annotations and check seals. Label this mode “Work model”. Clicking a page opens the authorized output. Never imply that an agent generated the illustrative mesh or a file for every tool call.

**Scene-building missions** get a real model. Each author returns a small declarative part manifest. The app validates and assembles exactly those parts. The recorded artifact determines dimensions, placement and materials. Change an accepted span length in a test and the visible end of the rail must move. This is the mode to film.

Build the first vertical slice with one saved real mission, one inspectable object and a reconnect. Then prove two independent authored parts can be validated and joined before investing in polish. The highest uncertainty is incremental artifact availability and supported concurrency. If outputs arrive only at completion, use smaller jobs. Never stretch a final file into a fictional live build.

