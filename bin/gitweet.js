#!/usr/bin/env node
/* gitweet — generate a pre-filled tweet link for your GitHub project.
 * Usage: npx gitweet [options]
 * Zero dependencies. Reads package.json + .gitweet.yml (optional).
 */
import fs from "node:fs";
import path from "node:path";
import { execSync } from "node:child_process";

const argv = process.argv.slice(2);
const has = (f) => argv.includes(f);
const get = (f) => { const i = argv.indexOf(f); return i !== -1 ? argv[i + 1] : null; };

const ROOT = process.cwd();

/* ── Read project info ── */
function readPkg() {
  const pkgPath = path.join(ROOT, "package.json");
  if (fs.existsSync(pkgPath)) {
    try { return JSON.parse(fs.readFileSync(pkgPath, "utf8")); } catch {}
  }
  return {};
}

function readConfig() {
  for (const name of [".gitweet.yml", ".gitweet.yaml", ".gitweet.json"]) {
    const p = path.join(ROOT, name);
    if (!fs.existsSync(p)) continue;
    const raw = fs.readFileSync(p, "utf8");
    if (name.endsWith(".json")) { try { return JSON.parse(raw); } catch {} }
    // simple YAML parser (key: value, one level deep only)
    const obj = {};
    for (const line of raw.split("\n")) {
      const m = line.match(/^([a-zA-Z_]+)\s*:\s*(.+)$/);
      if (m) obj[m[1].trim()] = m[2].trim().replace(/^['"]|['"]$/g, "");
    }
    return obj;
  }
  return {};
}

function getGitRemote() {
  try {
    const remote = execSync("git remote get-url origin 2>/dev/null", { encoding: "utf8" }).trim();
    // https://github.com/user/repo.git or git@github.com:user/repo.git
    const m = remote.match(/github\.com[/:](.+?)(?:\.git)?$/);
    return m ? `https://github.com/${m[1]}` : remote;
  } catch { return null; }
}

function getVersion() {
  // 1. --version flag
  if (get("--version-override")) return get("--version-override");
  // 2. latest git tag
  try {
    const tag = execSync("git describe --tags --abbrev=0 2>/dev/null", { encoding: "utf8" }).trim();
    if (tag) return tag;
  } catch {}
  // 3. package.json version
  return null;
}

/* ── Template substitution ── */
function substitute(template, vars) {
  return template.replace(/\{(\w+)\}/g, (_, k) => vars[k] !== undefined ? vars[k] : `{${k}}`);
}

/* ── Build tweet text ── */
function buildTweet(opts) {
  const DEFAULT_TEMPLATES = [
    "Just shipped {name} {version} — {description}\n\n{hashtags}\n{url}",
    "Just shipped {name} — {description}\n\n{hashtags}\n{url}",
  ];

  const vars = {
    name: opts.name || "my project",
    version: opts.version ? `v${opts.version.replace(/^v/, "")}` : "",
    description: opts.description || "",
    url: opts.url || "",
    hashtags: opts.hashtags || "#OpenSource",
    repo: opts.url || "",
  };

  // pick the right template based on whether we have a version
  const templateStr = opts.template ||
    (vars.version ? DEFAULT_TEMPLATES[0] : DEFAULT_TEMPLATES[1]);

  let text = substitute(templateStr, vars);
  // clean up double spaces/newlines
  text = text.replace(/\n{3,}/g, "\n\n").trim();
  return text;
}

/* ── Main ── */
function main() {
  if (has("--help") || has("-h")) {
    console.log(`
  gitweet — generate a tweet link for your GitHub project

  Usage:
    npx gitweet                     auto-detect from package.json + git
    npx gitweet --open              open the tweet link in your browser
    npx gitweet --dry               preview the tweet text without opening
    npx gitweet --platform linkedin generate a LinkedIn share link instead

  Config (.gitweet.yml in your repo root):
    template: "Just shipped {name} {version} — {description} {hashtags} {url}"
    hashtags: "#OpenSource #DevTools"
    url: https://your-custom-url.com

  Variables available in templates:
    {name}         project name (from package.json)
    {version}      latest git tag or package version
    {description}  project description
    {url}          GitHub repo URL
    {hashtags}     hashtags (from config or default)

  Examples:
    npx gitweet --open
    npx gitweet --dry
`);
    process.exit(0);
  }

  const pkg = readPkg();
  const config = readConfig();

  const name = get("--name") || config.name || pkg.name || path.basename(ROOT);
  const description = get("--description") || config.description || pkg.description || "";
  const version = getVersion() || pkg.version || "";
  const repoUrl = get("--url") || config.url || getGitRemote() ||
    (pkg.repository?.url || "").replace(/^git\+/, "").replace(/\.git$/, "") || "";
  const hashtags = get("--hashtags") || config.hashtags || "#OpenSource";
  const template = get("--template") || config.template || null;
  const platform = get("--platform") || "twitter";
  const open = has("--open");
  const dry = has("--dry");

  const text = buildTweet({ name, description, version, url: repoUrl, hashtags, template });

  if (dry) {
    console.log("\n📝 Tweet preview:\n");
    console.log("─".repeat(60));
    console.log(text);
    console.log("─".repeat(60));
    console.log(`\n${text.length} characters\n`);
    process.exit(0);
  }

  // Build share URL
  let shareUrl;
  if (platform === "linkedin") {
    shareUrl = `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(repoUrl)}&summary=${encodeURIComponent(text)}`;
  } else {
    shareUrl = `https://x.com/intent/tweet?text=${encodeURIComponent(text)}`;
  }

  console.log(`\n🐦 gitweet — ${platform === "linkedin" ? "LinkedIn" : "X / Twitter"} share link:\n`);
  console.log(shareUrl);
  console.log("\n📝 Preview:\n" + text + "\n");
  console.log(`(${text.length} characters)`);

  if (open) {
    // open in browser cross-platform
    const cmd = process.platform === "darwin" ? "open" :
      process.platform === "win32" ? "start" : "xdg-open";
    try {
      execSync(`${cmd} "${shareUrl}"`, { stdio: "ignore" });
      console.log("\n✅ Opened in your browser — just click Tweet!\n");
    } catch {
      console.log("\nOpen this URL manually to post:\n" + shareUrl + "\n");
    }
  } else {
    console.log("\nRun with --open to open directly in your browser.\n");
  }
}

main();
