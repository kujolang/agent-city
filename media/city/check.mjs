import "./replay.mjs";
import { execFileSync as exec } from "node:child_process";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
const file = "AgentCity.mp4";
const [v, a, c] = JSON.parse(
  exec("ffprobe", ["-v", "error", "-show_streams", "-of", "json", file]),
).streams;
assert.deepEqual(
  [
    v.width,
    v.height,
    v.r_frame_rate,
    +v.nb_frames,
    +v.duration,
    a.channels,
    c.codec_name,
  ],
  [1920, 1080, "24/1", 960, 40, 2, "mov_text"],
);
const clean = (s) => s.toString().replace(/\s+/g, " ").trim();
const captions = exec("ffmpeg", [
  "-v",
  "error",
  "-i",
  file,
  "-map",
  "0:s:0",
  "-f",
  "srt",
  "-",
]);
assert.equal(clean(captions), clean(readFileSync("captions.srt")));
assert.equal(
  clean(captions.toString().replace(/^\d+\r?$|^.*-->.*$/gm, "")),
  clean(readFileSync("transcript.txt")),
);
console.log("Verified export, captions and transcript");
// Sample the center of each four-second scene, clear of pixel transitions.
const stats = exec("ffmpeg", [
  "-v", "error", "-i", file, "-vf",
  "select='eq(mod(n,96),48)',signalstats,metadata=print:key=lavfi.signalstats.SATMAX:file=-",
  "-an", "-f", "null", "-",
]).toString();
const saturation = [...stats.matchAll(/SATMAX=(\d+)/g)].map(m => Number(m[1]));
assert.deepEqual(
  saturation.map(value => value > 20),
  [true, true, false, true, true, true, false, true, false, false],
  "Expected color in the five recorded clips and the Agent City hero",
);
console.log("Verified Agent City colors and monochrome graphics", saturation);
