import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { Journal, sha } from "../apps/gateway/journal";
import {
  CORE_VERSION,
  replay,
  verifyReplay,
} from "../packages/world-core/replay";
import type { CityEvent } from "../packages/protocol/index";

const fixtures: CityEvent[] = readFileSync(
  "tests/fixtures/phase1-observations.jsonl",
  "utf8",
)
  .trim()
  .split("\n")
  .map((row) => JSON.parse(row));
const terminal = fixtures.find(
  (event) =>
    event.type === "operation.finished" &&
    event.operation.capability === "rag.query",
);
if (!terminal || terminal.type !== "operation.finished")
  throw Error("Missing terminal fixture");
const events = Array.from(
  { length: 12_999 },
  (_, i): CityEvent => ({
    ...terminal,
    eventId: "perf-" + i,
    instance: "perf:" + (i % 25),
    source: "synthetic-perf",
    run: { namespace: "synthetic-perf", id: "run-" + (i % 25) },
    operation: { ...terminal.operation, id: "operation-" + i },
    order: i + 1,
    observedAt: i,
    occurredAt: i,
  }),
);
const distinctRun = [0, 1].map((i) => `synthetic-perf:run-${i}`);
const versions = {
  protocol: "1",
  adapter: "1",
  core: CORE_VERSION,
  map: "1",
  coreHash: "fixture",
  mapHash: "fixture",
};
const directory = mkdtempSync(join(tmpdir(), "city-replay-perf-"));
const checkpointPath = join(directory, "checkpoint.sqlite");
const legacyPath = join(directory, "legacy.sqlite");
const writer = new Journal(checkpointPath);
try {
  for (let offset = 0; offset < events.length; offset += 100)
    writer.append(events.slice(offset, offset + 100));
  writer.db.exec("VACUUM INTO '" + legacyPath.replaceAll("'", "''") + "'");
  const legacy = new Journal(legacyPath);
  legacy.db.exec("DELETE FROM meta WHERE key IN ('truth', 'checkpointHash')");
  legacy.close();
  const expected = sha(writer.state);
  const bundle = writer.bundle(versions);
  const fixturesByRun = distinctRun.map((run) => writer.bundle(versions, run));
  function measure(action: () => string, expectedHash: string) {
    if (action() !== expectedHash) throw Error("Warm-up output mismatch");
    const samples = Array.from({ length: 5 }, () => {
      const start = performance.now();
      const hash = action();
      const elapsed = performance.now() - start;
      if (hash !== expectedHash) throw Error("Measured output mismatch");
      return Number(elapsed.toFixed(2));
    });
    return samples.toSorted((a, b) => a - b);
  }
  const restore = (path: string) => {
    const journal = new Journal(path);
    try {
      return sha(journal.state);
    } finally {
      journal.close();
    }
  };
  console.log(
    JSON.stringify(
      {
        node: process.version,
        events: events.length,
        expected,
        bundleChecksum: bundle.checksum,
        replayMs: measure(() => sha(replay(bundle.events)), expected),
        verifyMs: measure(() => sha(verifyReplay(bundle)), expected),
        exportMs: measure(
          () => writer.bundle(versions).checksum,
          bundle.checksum,
        ),
        runExportMs: measure(
          () =>
            sha(
              distinctRun.map((run) => writer.bundle(versions, run).checksum),
            ),
          sha(fixturesByRun.map((subset) => subset.checksum)),
        ),
        checkpointRestoreMs: measure(() => restore(checkpointPath), expected),
        legacyRestoreMs: measure(() => restore(legacyPath), expected),
      },
      null,
      2,
    ),
  );
} finally {
  writer.close();
  rmSync(directory, { recursive: true, force: true });
}
