import { test, expect } from "vitest";
import { readFileSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { Journal, sha } from "../apps/gateway/journal";
import { reconnectFrames, worldFrame } from "../apps/gateway/sse";
import {
  replay,
  verifyReplay,
  CORE_VERSION,
} from "../packages/world-core/replay";
import { reduceTruth, initialTruth } from "../packages/world-core/index";
import type { CityEvent } from "../packages/protocol/index";
const events: CityEvent[] = readFileSync(
  "tests/fixtures/phase1-observations.jsonl",
  "utf8",
)
  .trim()
  .split("\n")
  .map((s) => JSON.parse(s));
const versions = {
  protocol: "1",
  adapter: "1",
  core: CORE_VERSION,
  map: "1",
  mapHash: "test-map",
  coreHash: "test-core",
};
test("pinned real journal replays identically and detects snapshot/version corruption", () => {
  const j = new Journal(":memory:");
  j.append(events);
  const b = j.bundle(versions);
  expect(sha(verifyReplay(b))).toBe(sha(replay(b.events)));
  expect(sha(j.bundle(versions))).toBe(sha(b));
  expect(() => verifyReplay({ ...b, snapshot: initialTruth() })).toThrow(
    "snapshot",
  );
  expect(() =>
    verifyReplay({ ...b, versions: { ...versions, core: "future" } }),
  ).toThrow("version");
  expect(() => replay([b.events[0], b.events[0]])).toThrow("identity");
  j.close();
});
test("durable retries, identity conflicts, malformed data and quota roll back atomically", () => {
  const j = new Journal(":memory:", 2);
  const first = events[0];
  j.append([first], { sourceCursor: "one" });
  expect(j.append([first])).toHaveLength(0);
  expect(() =>
    j.append([{ ...first, source: "conflict" } as CityEvent], {
      sourceCursor: "bad",
    }),
  ).toThrow("identity");
  expect(() =>
    j.append([
      {
        ...first,
        eventId: "new",
        unknown: "private prompt",
      } as unknown as CityEvent,
    ]),
  ).toThrow();
  expect(j.get("sourceCursor")).toBe("one");
  expect(j.state.order).toBe(1);
  expect(() =>
    j.append([
      { ...first, eventId: "two" },
      { ...first, eventId: "three" },
    ]),
  ).toThrow("quota");
  expect(j.state.order).toBe(1);
  expect(j.events()).toHaveLength(1);
  j.close();
});
test("restart preserves cursor and complete journal; reducer leaves prior snapshots immutable", () => {
  const dir = mkdtempSync(join(tmpdir(), "city-journal-"));
  const path = join(dir, "journal.sqlite");
  let j = new Journal(path);
  j.append(events, { sourceCursor: "cursor" });
  const hash = sha(j.state);
  j.close();
  j = new Journal(path);
  expect(j.get("sourceCursor")).toBe("cursor");
  expect(sha(j.state)).toBe(hash);
  expect(j.append(events)).toHaveLength(0);
  const before = j.state;
  const copy = sha(before);
  reduceTruth(before, {
    ...events[0],
    eventId: "fresh",
    order: before.order + 1,
  });
  expect(sha(before)).toBe(copy);
  j.close();
  rmSync(dir, { recursive: true });
});

test("checkpoints detect altered snapshots before serving truth", () => {
  const dir = mkdtempSync(join(tmpdir(), "city-checkpoint-"));
  const path = join(dir, "journal.sqlite");
  const j = new Journal(path);
  j.set("truth", JSON.stringify(initialTruth()));
  j.set("checkpointHash", "altered");
  j.close();
  expect(() => new Journal(path)).toThrow("Checkpoint checksum");
  rmSync(dir, { recursive: true });
});

test("replays a long journal without a checkpoint and preserves run exports", () => {
  const dir = mkdtempSync(join(tmpdir(), "city-journal-recovery-"));
  const path = join(dir, "journal.sqlite");
  const template = events.find((event) => event.type === "operation.finished")!;
  const observations = Array.from({ length: 2001 }, (_, i) => ({
    ...template,
    eventId: "recovery-" + i,
    order: i + 1,
  }));
  try {
    const journal = new Journal(path);
    const expected = sha(observations.reduce(reduceTruth, initialTruth()));
    try {
      journal.append(observations);
      const run = template.run.namespace + ":" + template.run.id;
      const bundle = journal.bundle(versions, run);
      expect(bundle.events.map((event) => event.eventId)).toEqual(
        observations.map((event) => event.eventId),
      );
      expect(sha(verifyReplay(bundle))).toBe(expected);
      journal.db.exec(
        "DELETE FROM meta WHERE key IN ('truth', 'checkpointHash')",
      );
    } finally {
      journal.close();
    }
    const recovered = new Journal(path);
    try {
      expect(sha(recovered.state)).toBe(expected);
    } finally {
      recovered.close();
    }
    expect(() =>
      replay([...observations, { ...observations[0], order: 2002 }]),
    ).toThrow("Replay order or identity conflict");
  } finally {
    rmSync(dir, { recursive: true });
  }
});

test("batched reduction matches individual events across gaps, duplicates and attempts without mutating inputs", async () => {
  const { reduceMany } = await import("../packages/world-core/index");
  const sequence = [
    ...events,
    ...events.map((e, i) => ({
      ...e,
      eventId: "next-" + i,
      order: events.length + i + 1,
    })),
  ];
  const initial = initialTruth(),
    before = sha(initial);
  const individual = sequence.reduce(reduceTruth, initial);
  for (const size of [1, 7, 25, 100]) {
    let state = initial;
    for (let i = 0; i < sequence.length; i += size)
      state = reduceMany(state, sequence.slice(i, i + size));
    expect(sha(state)).toBe(sha(individual));
  }
  expect(sha(initial)).toBe(before);
});

test("SSE reconnect resets before queuing an oversized history and preserves exact cursors", () => {
  const journal = new Journal(":memory:");
  try {
    const insert = journal.db.prepare("INSERT INTO journal VALUES(?,?,?,?)");
    const cursor = (sequence: number) => `fixture:${sequence}`;
    const first = JSON.stringify({ text: "é".repeat(15) });
    const second = JSON.stringify({ text: "雪".repeat(20) });
    insert.run(1, "one", "", first);
    insert.run(2, "two", "", second);
    const frames = [
      worldFrame(cursor(1), first),
      worldFrame(cursor(2), second),
    ];
    const bytes = Buffer.byteLength(frames.join(""));
    expect(reconnectFrames(journal.db, 0, cursor, bytes - 1)).toBeNull();
    expect(reconnectFrames(journal.db, 0, cursor, bytes)).toEqual(frames);
    expect(reconnectFrames(journal.db, 1, cursor, bytes)).toEqual([frames[1]]);
    for (let index = 3; index <= 1001; index++) {
      insert.run(index, `id-${index}`, "", "{}");
    }
    expect(reconnectFrames(journal.db, 0, cursor)).toBeNull();
    expect(reconnectFrames(journal.db, 1, cursor)).toHaveLength(1000);
  } finally {
    journal.close();
  }
});
