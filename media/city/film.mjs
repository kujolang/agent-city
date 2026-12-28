import { createCanvas, loadImage } from "@napi-rs/canvas";
import { readFileSync, writeFileSync } from "node:fs";
import { once } from "node:events";
import { logo } from "./brand.mjs";

const W = 1920,
  H = 1080,
  canvas = createCanvas(W, H),
  c = canvas.getContext("2d");
const hero = await loadImage("hero.webp");
const proof = JSON.parse(readFileSync("proof.json", "utf8"));
const ink = "#090909",
  white = "#fff",
  gray = "#dedede";
const clamp = (x) => Math.max(0, Math.min(1, x));
const ease = (x) => 1 - (1 - clamp(x)) ** 4;
function box(x, y, w, h, col = ink) {
  c.fillStyle = col;
  c.fillRect(x, y, w, h);
}
function text(str, x, y, size, col = ink, align = "left") {
  c.font = size + 'px "Departure Mono"';
  c.fillStyle = col;
  c.textAlign = align;
  c.fillText(String(str), x, y);
}
const frames = new Map();
async function shot(name) {
  if (!frames.has(name))
    frames.set(name, await loadImage("frames/" + name + ".png"));
  if (frames.size > 6) frames.delete(frames.keys().next().value);
  return frames.get(name);
}
function pointer(x, y, s, f, b) {
  const shape = [
    "X",
    "XX",
    "XOX",
    "XOOX",
    "XOOOX",
    "XOOOOX",
    "XOOOOOX",
    "XOOOOOOX",
    "XOOOOOOOX",
    "XOOOOXXXXX",
    "XOOXOX",
    "XOX XOX",
    "XX  XOX",
    "     XX",
  ];
  shape.forEach((row, j) =>
    [...row].forEach((v, i) => {
      if (v !== " ") box(x + i * s, y + j * s, s, s, v === "X" ? f : b);
    }),
  );
}
async function draw(t) {
  const n = Math.floor(t / 4),
    u = t % 4,
    p = ease(u / 0.65);
  const dark = [0, 1, 4, 7, 8].includes(n),
    f = dark ? white : ink,
    b = dark ? ink : white;
  box(0, 0, W, H, b);
  const line = (s, x, y, z, d = 0, col = f) => {
    const a = ease((u - d) / 0.52);
    c.globalAlpha = a;
    text(s, x, y + 69 * (1 - a), z, col);
    c.globalAlpha = 1;
  };
  const tag = (s, x, y, z = 48) => {
    box(x, y - z - 17, 50 + s.length * z * 0.62, z + 42, f);
    text(s, x + 24, y, z, b);
  };
  const mid = (s, x, y, z, col = f) => text(s, x, y, z, col, "center");
  const clips = {
    0: [14.65, "See what", "agents do.", "Recorded run"],
    3: [6, "Library", "Find context.", "Coder   /   retrieval"],
    4: [21.2, "MCP Center", "Read docs.", "Coder   /   tool call"],
    5: [31, "Workshop", "Build it.", "release-notes.kujo"],
    7: [45, "Dojo", "Check it.", "Kujo checker"],
  };
  if (clips[n]) {
    const [start, top, bottom, who] = clips[n];
    const left = n === 4 || n === 7,
      x = left ? 60 : 963,
      tx = left ? 1040 : 91;
    const img = await shot("city" + Math.floor((start + u) * 12));
    c.imageSmoothingEnabled = false;
    c.drawImage(img, x + (left ? -1 : 1) * (1 - p) * 125, 118, 896, 840);
    c.imageSmoothingEnabled = true;
    line(top, tx, 411, n === 3 ? 133 : 118);
    line(bottom, tx, 570, n === 3 ? 96 : 119, 0.12);
    if (u > 0.42) tag(who, tx, 731, n === 0 ? 49 : 47);
    if (n === 0)
      pointer(tx + 635 + 75 * (1 - p), 741 + 17 * Math.sin(t * 3), 10, b, f);
  } else if (n === 1) {
    c.drawImage(hero, 368, 0, 1920, 1080);
    box(0, 0, 942, H, "#060b10");
    line("Agent", 88, 406, 219);
    line("City", 88, 636, 219, 0.11);
    tag("Tool activity, mapped", 97, 814, 48);
  } else if (n === 2) {
    line("The assignment", 97, 291, 155);
    tag("Build a release notes tool", 105, 471, 66);
    line("changes.txt", 107, 699, 84, 0.31);
    line("RELEASE-NOTES.md", 890, 699, 81, 0.5);
    for (let i = 0; i < 5; i++)
      box(794 - Math.abs(i - 2) * 15, 628 + i * 15, 15, 15);
    line("Trim spaces. Skip blank lines. Keep the order.", 110, 862, 49, 0.7);
    pointer(1490 + 165 * (1 - p), 369 + 18 * Math.cos(t * 3), 10, f, b);
  } else if (n === 6) {
    c.drawImage(
      await shot(String(Math.min(23, Math.floor(u * 6)))),
      1050,
      153,
      750,
      750,
    );
    line("Second", 102, 375, 157);
    line("opinion.", 102, 550, 157, 0.14);
    tag("code-reviewer", 106, 711, 57);
    line("Static review    /    Grade A", 110, 872, 46, 0.7);
  } else if (n === 8) {
    line("3 entries matched.", 102, 265, 135);
    line("kujo run release-notes.kujo --interpreter", 109, 407, 55, 0.05, gray);
    const entries = proof.output.split("\n").slice(2);
    entries.forEach((item, i) => {
      const q = ease((u - 0.45 - i * 0.32) / 0.55),
        y = 571 + i * 108;
      line(item, 110, y, 70, 0.3 + i * 0.32);
      if (q > 0.3) {
        c.save();
        c.translate(1710, y - 29);
        c.rotate(-Math.PI / 4);
        box(-40, -27, 12, 38 * q, f);
        box(-40, 1, 84 * q, 12, f);
        c.restore();
      }
    });
    if (u > 1.66)
      tag("Exact match   /   " + proof.bytes + " bytes", 111, 944, 46);
  } else {
    logo(c, 580, 260, 248);
    text("Kujo", 890, 465, 167);
    mid("Agent City", 960, 660, 96);
    mid("kujolang.ai/ecosystem/agent-city/", 960, 790, 46);
  }
  if (n < 9) {
    text("KUJO   /   Agent City", 90, 75, 34, f);
    text(
      [
        "RECORDED RUN",
        "OBSERVED TOOL ACTIVITY",
        "MISSION",
        "RECORDED RUN",
        "RECORDED RUN",
        "RECORDED RUN",
        "REVIEW RECORD",
        "RECORDED RUN",
        "LOCAL REPLAY",
      ][n],
      1822,
      75,
      34,
      f,
      "right",
    );
  }
  if (n && u < 0.3) {
    for (let x = 0; x < W; x += 80)
      for (let y = 0; y < H; y += 80) {
        const q = clamp(
          1 - u * 6 + (((x / 80) * 17 + (y / 80) * 13) % 19) / 24,
        );
        if (q > 0) box(x + 40 * (1 - q), y + 40 * (1 - q), 80 * q, 80 * q, b);
      }
  }
}
if (process.argv.includes("preview")) {
  for (let i = 0; i < 10; i++) {
    await draw(i * 4 + 2.5);
    writeFileSync("shot" + i + ".png", canvas.toBuffer("image/png"));
  }
} else
  for (let i = 0; i < 960; i++) {
    await draw(i / 24);
    if (!process.stdout.write(canvas.data()))
      await once(process.stdout, "drain");
  }
