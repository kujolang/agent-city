import { execFileSync } from "node:child_process";
import {
  mkdtempSync,
  writeFileSync,
  readFileSync,
  rmSync,
  mkdirSync,
  copyFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import assert from "node:assert/strict";
const root = resolve("../../evidence/reviewed-release-tool/repaired");
const read = (f) => readFileSync(join(root, f), "utf8");
const mission = JSON.parse(read("proof.json")),
  artifact = JSON.parse(read("artifact.json")),
  review = JSON.parse(read("review.json"));
assert.equal(mission.status, "completed");
assert.equal(artifact.id, mission.mission);
assert.equal(artifact.validation.outputCheck.status, "passed");
assert.equal(review.agent, "reviewer");
assert.ok(review.commentary.startsWith("Grade: A."));
const dir = mkdtempSync(join(tmpdir(), "city-notes-"));
try {
  mkdirSync(join(dir, "project"));
  copyFileSync(join(root, "changes.txt"), join(dir, "project/changes.txt"));
  copyFileSync(
    join(root, "release-notes.kujo"),
    join(dir, "release-notes.kujo"),
  );
  const stdout = execFileSync(
    process.env.KUJO_BIN || "kujo",
    ["run", "release-notes.kujo", "--interpreter"],
    { cwd: dir, encoding: "utf8" },
  );
  const output = readFileSync(join(dir, "project/RELEASE-NOTES.md"), "utf8");
  assert.equal(output, read("RELEASE-NOTES.md"));
  assert.equal(stdout, output + "\n");
  assert.equal(Buffer.byteLength(output), 97);
  const proof = {
    mission: mission.mission,
    scenes: mission.scenes,
    profiles: mission.agents.map((a) => a.profile),
    input: read("changes.txt"),
    review: review.commentary,
    syntax: artifact.validation.syntax,
    workcellExit: artifact.workcell.exitCode,
    output,
    bytes: Buffer.byteLength(output),
    stdoutMatch: true,
  };
  if (process.argv.includes("--record"))
    writeFileSync("proof.json", JSON.stringify(proof, null, 2) + "\n");
  assert.deepEqual(proof, JSON.parse(readFileSync("proof.json")));
  console.log("Verified recorded mission, review, exact output and stdout");
} finally {
  rmSync(dir, { recursive: true, force: true });
}
