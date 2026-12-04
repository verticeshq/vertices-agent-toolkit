import assert from "node:assert/strict";
import { cpSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve, sep } from "node:path";
import { afterEach, beforeEach, test } from "node:test";
import { fileURLToPath } from "node:url";
import { buildPortal } from "./build-portal.ts";

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
let root = "";

beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), "build-portal-"));
  cpSync(join(repoRoot, "skills", "vertices-search"), join(root, "skills", "vertices-search"), {
    recursive: true,
    filter: (path) => !path.split(sep).includes("node_modules"),
  });
  cpSync(join(repoRoot, "portal-overlays"), join(root, "portal-overlays"), { recursive: true });
});

afterEach(() => rmSync(root, { recursive: true, force: true }));

const read = (...parts: string[]) => readFileSync(join(root, ...parts), "utf8");
const edit = (path: string, from: string | RegExp, to: string) => {
  const file = join(root, path);
  const before = readFileSync(file, "utf8");
  const after = before.replace(from, to);
  assert.notEqual(after, before, `test setup: ${path} was not changed`);
  writeFileSync(file, after);
};

test("builds the portal with the country default and portal version", () => {
  const out = buildPortal("in", root);
  assert.equal(out, join(root, "dist", "portals", "in", "vertices-search"));
  assert.match(read("dist/portals/in/vertices-search/cli/src/cli.ts"), /f\.country\?\?="IN"/);
  assert.match(read("dist/portals/in/vertices-search/cli/package.json"), /"version": "1\.0\.0"/);
  assert.match(read("dist/portals/in/vertices-search/cli/tests/cli.test.ts"), /India portal defaults country/);
  assert.match(read("dist/portals/in/vertices-search/SKILL.md"), /India/);
  assert.equal(existsSync(join(out, "cli", "node_modules")), false);
});

test("leaves the standalone skill untouched", () => {
  const before = read("skills/vertices-search/cli/src/cli.ts");
  buildPortal("in", root);
  assert.equal(read("skills/vertices-search/cli/src/cli.ts"), before);
  assert.doesNotMatch(before, /f\.country\?\?=/);
});

test("rebuilds from scratch and drops stale files", () => {
  const out = buildPortal("in", root);
  writeFileSync(join(out, "stale.txt"), "old");
  buildPortal("in", root);
  assert.equal(existsSync(join(out, "stale.txt")), false);
});

test("fails when the source drifts from an overlay replacement", () => {
  edit("skills/vertices-search/cli/src/cli.ts", 'if(command==="search")buildSearch(f);', 'if(command==="search")buildSearch(f,true);');
  assert.throws(() => buildPortal("in", root), /cli\/src\/cli\.ts: expected exactly one match/);
});

test("fails when a replacement would match more than once", () => {
  edit("portal-overlays/in/portal.json", '"from": "  if(command===\\\"search\\\")buildSearch(f);"', '"from": "const "');
  assert.throws(() => buildPortal("in", root), /expected exactly one match/);
});

test("fails when the standalone skill loses Claude explicit invocation", () => {
  edit("skills/vertices-search/SKILL.md", /^disable-model-invocation: true$/m, "disable-model-invocation: false");
  assert.throws(() => buildPortal("in", root), /standalone skill: SKILL\.md must keep disable-model-invocation: true/);
});

test("fails when the standalone skill loses Codex explicit invocation", () => {
  edit("skills/vertices-search/agents/openai.yaml", "allow_implicit_invocation: false", "allow_implicit_invocation: true");
  assert.throws(() => buildPortal("in", root), /standalone skill: openai\.yaml must keep allow_implicit_invocation: false/);
});

test("fails when the portal overlay would enable the skill", () => {
  edit("portal-overlays/in/files/SKILL.md", /^enabled: false$/m, "enabled: true");
  assert.throws(() => buildPortal("in", root), /portal in: SKILL\.md must keep enabled: false/);
});

test("fails when the portal overlay would allow implicit Codex invocation", () => {
  edit("portal-overlays/in/files/agents/openai.yaml", "allow_implicit_invocation: false", "allow_implicit_invocation: true");
  assert.throws(() => buildPortal("in", root), /portal in: openai\.yaml must keep allow_implicit_invocation: false/);
});

test("rejects missing, malformed and unknown portal codes", () => {
  assert.throws(() => buildPortal(undefined, root), /usage/);
  assert.throws(() => buildPortal("../in", root), /usage/);
  assert.throws(() => buildPortal("INDIA", root), /usage/);
  assert.throws(() => buildPortal("xx", root), /no overlay found at portal-overlays\/xx/);
});
