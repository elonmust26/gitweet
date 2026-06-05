import { execFileSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const bin = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "bin", "gitweet.js");
let pass=0, fail=0;
const ok=(c,l)=>{console.log(`${c?"✓":"✗"} ${l}`);c?pass++:fail++;};

function run(args) {
  return execFileSync("node", [bin, ...args], { encoding: "utf8" });
}

// --dry mode
const dry = run(["--name","testapp","--version-override","2.0.0","--description","A test tool","--url","https://github.com/test/testapp","--hashtags","#Test","--dry"]);
ok(dry.includes("testapp"), "dry includes name");
ok(dry.includes("v2.0.0"), "dry includes version");
ok(dry.includes("A test tool"), "dry includes description");
ok(dry.includes("#Test"), "dry includes hashtags");
ok(dry.includes("https://github.com/test/testapp"), "dry includes URL");
ok(dry.includes("characters"), "dry shows char count");

// --help
const help = run(["--help"]);
ok(help.includes("npx gitweet"), "help shows usage");
ok(help.includes("{name}"), "help shows variables");
ok(help.includes("--open"), "help shows --open flag");

// URL output (no --open, no --dry)
const out = run(["--name","proj","--description","desc","--url","https://github.com/x/proj","--hashtags","#OS"]);
ok(out.includes("x.com/intent/tweet"), "output contains tweet intent URL");
ok(out.includes("encodeURIComponent") === false, "output is decoded (not raw encode call)");

// LinkedIn
const li = run(["--name","proj","--description","desc","--url","https://github.com/x/proj","--platform","linkedin"]);
ok(li.includes("linkedin.com/sharing"), "linkedin platform generates linkedin URL");

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
