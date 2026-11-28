# Agent City replay and recovery performance

- Repository `kujolang/agent-city`
- Branch `codex/agent-city-performance`
- Starting commit `aa45f38889582413fcba17d87903a0cc6638fb25`, the previously verified security branch
- Verified code commit `f5001873b3bee8e4ce98c2586c74a9fdf013fe23`
- Scope covers offline replay, archive export, and recovery of the local SQLite observer journal.

Agent City projects telemetry into world state for its interactive observer. The gateway persists observations in SQLite. The browser and offline CLI share world state and replay contracts through `packages/world-core`.

## Findings

| ID | Priority | Finding | Action |
| --- | --- | --- | --- |
| AC-P01 | P1 | Replay verification and archive export projected each observation separately. The world reducer copied its recent identity window and the affected agent's operation map on every call. | Reuse the existing batch reducer. Verify replay order and global identity uniqueness before projection. Keep journal export's ordered event list, snapshot and checksum. |
| AC-P02 | P1 | Starting the gateway materialized the entire journal tail and projected observations one at a time. Recovery without a checkpoint could read all retained rows at once. | Iterate rows in sequence and project batches of at most 1,000 observations. Preserve the checkpoint checksum check and journal format. |

## Coverage and compatibility

| Checklist phases | Evidence and scope |
| --- | --- |
| 0–2 | Read the gateway journal, reducer, browser and CLI replay entry points, test fixtures, package manifests, and throughput workflow. Both paths reuse the existing reducer and SQLite connection. |
| 3–6 | Measured offline replay, verification, archive export, and journal recovery. Checked identities, state and bundle integrity. Browser playback, live ingestion, model context, and tool schema size were outside this workload. |
| 7–10 | Checked replay rejection, transaction boundaries, checkpoint integrity, schema compatibility, and source-version pins. Replay validates the complete order and identity sequence before checking reducer semantics. Files with multiple simultaneous defects may report the order or identity defect first. |
| 11–13 | The change uses the existing dependencies and verification pipeline. Regression coverage compares replay, export, and checkpoint-free recovery with single-event projection and checks duplicate identities after the recent-event window rolls over. |
| 14–16 | Added a reproducible local profile. Renderer, Workcell, installer, and release-gate cleanup were outside this performance pass. |
| 17–18 | Verified the scoped code changes with the profile and the full repository verification command. |

The replay schema, world-core version, pinned reducer source, journal schema, and HTTP and CLI entry points are preserved. No cross-repository changes are required. The measurements cover the local Node/SQLite paths. They do not establish browser, Watchdog transport, or release throughput.

## Benchmark

Run `node --import tsx scripts/replay-profile.ts` from the repository root. To repeat the baseline, copy the profile script to the same path in a checkout of the starting commit. Both runs used Node 26.12.1 on macOS x86-64 (Intel i7-9750H), with a fresh local SQLite fixture of 12,999 completed events spanning 25 agents. Each workload had one warm-up and five timed samples. Timings include the same output hash verification work on both revisions. Setup and fixture writes are outside the timings.

| Workload | Baseline median (range), ms | Hardened median (range), ms | Speedup |
| --- | ---: | ---: | ---: |
| Replay projection | 11,337 (10,082–12,823) | 1,378 (1,170–1,510) | 8.23× |
| Verify replay and snapshot | 11,348 (11,027–12,641) | 1,664 (1,600–1,851) | 6.82× |
| Full archive export | 12,931 (12,452–13,939) | 2,057 (1,700–2,366) | 6.28× |
| Two single-run exports | 398 (374–430) | 272 (260–305) | 1.46× |
| Restore from checkpoint plus 999 rows | 956 (952–1,774) | 600 (525–739) | 1.59× |
| Restore all rows without a checkpoint | 13,541 (12,289–16,915) | 1,867 (1,416–3,307) | 7.25× |

Both runs produced the same world-state SHA-256 `26309a8693b9acc0438897c013ebb243f69cfda95f2864d9cde1c7b570f4af2c` and archive checksum `519891942069063affbf73efcb23eb779557abd4b8b6b7c8a0f0de5b8241beab`. The recovery loop retains at most 1,000 decoded tail observations between reduction calls. Peak memory was outside the benchmark.

## Verification

- `npm ci --no-audit --no-fund` installed the locked dependencies.
- `VITEST_MAX_WORKERS=4 npm run verify` passed on both revisions. The baseline passed 190 tests and the hardened revision passed 191 across the same 69 files. Type checking, architecture boundaries, map validation, and production build passed.
- `node --import tsx scripts/replay-profile.ts` completed all six workloads. The baseline used the same script under `.runtime/performance` with corresponding relative import paths.
- `node_modules/.bin/prettier --check apps/gateway/journal.ts packages/world-core/replay.ts scripts/replay-profile.ts tests/hardening.test.ts` and `git diff --check` passed.
