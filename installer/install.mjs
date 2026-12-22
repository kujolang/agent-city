import { copyPrivateNode } from "./private-node.mjs";
import { managedLauncher } from "./launcher.mjs";
import { maintain } from "./lifecycle.mjs";
import {
  mkdir,
  cp,
  readFile,
  writeFile,
  rename,
  lstat,
  rm,
  chmod,
  mkdtemp,
  open,
  realpath,
} from "node:fs/promises";
import { resolve, dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { homedir } from "node:os";
import { spawn } from "node:child_process";
import { createRequire } from "node:module";
import { createHash } from "node:crypto";
const source = resolve(dirname(fileURLToPath(import.meta.url)), "..");
export function validateSources(lock) {
  const required = [
    "agents-sdk",
    "dispatch",
    "watchdog",
    "rag",
    "eval",
    "mcp",
    "workcell",
    "kujo-agents",
  ];
  if (
    lock?.schema !== "agent-city.install-sources.v1" ||
    lock.runtime !== "1.11.0" ||
    !lock.repositories ||
    Object.keys(lock.repositories).length !== required.length ||
    required.some(
      (repo) => !/^[a-f0-9]{40}$/.test(lock.repositories[repo] || ""),
    )
  )
    throw Error(
      "Invalid source lock: all pinned runtime producers are required",
    );
}
export function options(args) {
  let prefix = join(homedir(), ".local", "share", "agent-city"),
    start = true,
    action = "install";
  for (let i = 0; i < args.length; i++) {
    if (args[i] === "--prefix" && args[i + 1]) prefix = resolve(args[++i]);
    else if (args[i] === "--no-start") start = false;
    else if (["--update", "--uninstall"].includes(args[i])) {
      if (action !== "install")
        throw Error("Choose only one maintenance action");
      action = args[i].slice(2);
    } else
      throw Error(
        "Usage: install.sh [--prefix DIRECTORY] [--no-start] [--update | --uninstall]",
      );
  }
  return { prefix: resolve(prefix), start, action };
}
export function command(executable, args, cwd, timeout = 300_000) {
  return new Promise((done, fail) => {
    const child = spawn(executable, args, {
      cwd,
      stdio: "inherit",
      env: {
        ...process.env,
        npm_config_audit: "false",
        npm_config_fund: "false",
      },
      timeout,
    });
    child.once("error", fail);
    child.once("exit", (code, signal) =>
      code === 0
        ? done()
        : fail(Error(`${executable} exited ${code ?? signal}`)),
    );
  });
}
export async function validateArchive(archive, execute) {
  const names = await execute("tar", ["-tzf", archive]);
  const details = await execute("tar", ["-tvzf", archive]);
  if (
    details
      .trim()
      .split("\n")
      .some((line) => !["-", "d"].includes(line[0]))
  )
    throw Error("Source archive links or special files are not allowed");
  const paths = names.trim().split("\n");
  if (
    !paths.length ||
    paths.some(
      (p) =>
        p.startsWith("/") || p.includes("\\") || p.split("/").includes(".."),
    )
  )
    throw Error("Unsafe source archive paths");
  const top = paths[0].split("/")[0];
  if (paths.some((p) => p.split("/")[0] !== top))
    throw Error("Source archive must have one root");
}
async function output(executable, args) {
  return new Promise((done, fail) => {
    const child = spawn(executable, args, {
      stdio: ["ignore", "pipe", "pipe"],
      timeout: 30_000,
    });
    let result = "";
    child.stdout.on("data", (b) => {
      result += b;
      if (result.length > 4_000_000) child.kill();
    });
    child.once("error", fail);
    child.once("exit", (code) =>
      code === 0
        ? done(result)
        : fail(Error("Source archive inspection failed")),
    );
  });
}
export async function downloadArchive(url, path, maxBytes = 128 * 1024 * 1024) {
  const response = await fetch(url, { signal: AbortSignal.timeout(180_000) });
  const body = response.body;
  if (!response.ok || !body) {
    await body?.cancel().catch(() => {});
    throw Error(`Source download failed: ${response.status} ${url}`);
  }
  const file = await open(path, "wx", 0o600).catch(async (error) => {
    await body.cancel().catch(() => {});
    throw error;
  });
  const hash = createHash("sha256");
  let complete = false;
  async function* archiveChunks() {
    let bytes = 0;
    for await (const chunk of body) {
      bytes += chunk.byteLength;
      if (bytes > maxBytes) throw Error("Source archive exceeds install limit");
      hash.update(chunk);
      yield chunk;
    }
  }
  try {
    await file.writeFile(archiveChunks());
    complete = true;
  } finally {
    try {
      await file.close();
    } finally {
      if (!complete) await rm(path, { force: true });
    }
  }
  return hash.digest("hex");
}
export async function install({ prefix, start }) {
  const [major, minor, patch] = process.versions.node.split(".").map(Number);
  if (!(major === 24 && (minor > 22 || minor === 22 && patch >= 1) ||
        major === 26 && (minor > 12 || minor === 12 && patch >= 1) || major > 26))
    throw Error(
      "Patched Node 24.22.1+ or 26.12.1+ required; use install.sh to prepare a private Node runtime",
    );
  if (
    !["darwin", "linux"].includes(process.platform) ||
    !["x64", "arm64"].includes(process.arch)
  )
    throw Error("Unqualified installer platform");
  try {
    await lstat(prefix);
    throw Error(
      "Destination already exists; choose a new --prefix. Existing installs and missions are never overwritten.",
    );
  } catch (e) {
    if (e.code !== "ENOENT") throw e;
  }
  const lock = JSON.parse(
    await readFile(join(source, "installer/sources.json"), "utf8"),
  );
  validateSources(lock);
  await mkdir(dirname(prefix), { recursive: true });
  const stage = await mkdtemp(join(dirname(prefix), ".agent-city-staging-"));
  let installed = false;
  try {
    const app = join(stage, "agent-city");
    await mkdir(app);
    for (const item of [
      "apps",
      "packages",
      "assets",
      "scripts",
      "integrations",
      "installer",
      "docs",
      "package.json",
      "package-lock.json",
      "tsconfig.json",
      "LICENSE",
      "README.md",
      "TRY-AGENT-CITY.md",
      "WORKING-EXPERIENCE.md",
      "RELEASE-CHECKLIST.md",
      "RELEASE-QUALIFICATION.md",
      "RELEASE-NEXT.md",
      "CHANGELOG.md",
      "Start Agent City.command",
    ])
      await cp(join(source, item), join(app, item), { recursive: true });
    const archives = {};
    for (const [repo, sha] of Object.entries(lock.repositories)) {
      if (!/^[a-z-]+$/.test(repo) || !/^[a-f0-9]{40}$/.test(sha))
        throw Error("Invalid repository pin");
      console.log(`Installing ${repo} @ ${sha.slice(0, 12)}`);
      const archive = join(stage, repo + ".tar.gz");
      archives[repo] = await downloadArchive(
        `https://codeload.github.com/kujolang/${repo}/tar.gz/${sha}`,
        archive,
      );
      await validateArchive(archive, output);
      const dir = join(stage, repo);
      await mkdir(dir);
      await command(
        "tar",
        ["-xzf", archive, "--strip-components=1", "-C", dir],
        stage,
      );
      await rm(archive);
    }
    await command(
      "npm",
      ["ci", "--ignore-scripts"],
      join(app, "installer/runtime"),
    );
    const require = createRequire(join(app, "installer/runtime/package.json"));
    const runtime = require("@kujolang/kujo-runtime");
    const binary = runtime.resolveKujoBinary();
    const binaryDir = join(stage, "kujo/target/release");
    await mkdir(binaryDir, { recursive: true });
    await cp(binary, join(binaryDir, "kujo"));
    await chmod(join(binaryDir, "kujo"), 0o755);
    await command(join(binaryDir, "kujo"), ["--version"], stage);
    await command("npm", ["ci"], app);
    await command("npm", ["run", "build"], app);
    // Prepare a managed Node copy only when bootstrap had to supply Node.
    if (process.env.CITY_BOOTSTRAP_NODE_DIR)
      await copyPrivateNode(
        process.env.CITY_BOOTSTRAP_NODE_DIR,
        join(stage, ".node"),
      );
    await writeFile(join(stage, "start.command"), managedLauncher, {
      mode: 0o755,
    });
    await writeFile(
      join(stage, "install-receipt.json"),
      JSON.stringify(
        {
          schema: "agent-city.install.v1",
          cityRevision:
            process.env.CITY_INSTALL_REF || "local-source-unqualified",
          sources: lock,
          archiveSha256: archives,
          runtimeSha256: createHash("sha256")
            .update(await readFile(binary))
            .digest("hex"),
          platform: process.platform,
          arch: process.arch,
          installedAt: new Date().toISOString(),
          qualification: "PREVIEW: release gates incomplete",
        },
        null,
        2,
      ),
      { mode: 0o600 },
    );
    await rename(stage, prefix);
    installed = true;
    console.log(
      `Installed Agent City at ${prefix}\nStart: ${join(prefix, "start.command")}\nConfigure your model in Mission Command. No credentials or existing missions were imported.`,
    );
    if (start) await command("sh", [join(prefix, "start.command")], prefix, 0);
  } finally {
    if (!installed) await rm(stage, { recursive: true, force: true });
  }
}
if (
  process.argv[1] &&
  (await realpath(resolve(process.argv[1]))) ===
    (await realpath(fileURLToPath(import.meta.url)))
) {
  const opts = options(process.argv.slice(2));
  const work =
    opts.action === "install"
      ? install(opts)
      : maintain({
          prefix: opts.prefix,
          action: opts.action,
          prepare: (prefix) => install({ prefix, start: false }),
        }).then((result) => {
          console.log(
            `${result.action}: ${result.prefix}\nRetained complete backup: ${result.backup}\nNo saved runs or credentials were deleted. Update does not start automatically.`,
          );
        });
  work.catch((e) => {
    console.error(e.message);
    process.exitCode = 1;
  });
}
