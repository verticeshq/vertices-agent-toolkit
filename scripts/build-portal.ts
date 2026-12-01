// Builds a community-portal copy of the vertices-search skill into dist/portals/<code>/vertices-search.
// Usage: bun run scripts/build-portal.ts <code>   (for example: in)
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

type Replacement = { file: string; from: string; to: string };
type Append = { file: string; source: string };
type PortalConfig = { replace: Replacement[]; append: Append[] };

const defaultRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");

function assertExplicitInvocation(dir: string, label: string) {
  const frontmatter = readFileSync(join(dir, "SKILL.md"), "utf8").split("---")[1] ?? "";
  const codex = readFileSync(join(dir, "agents", "openai.yaml"), "utf8");
  if (!/^enabled: false$/m.test(frontmatter)) throw new Error(`${label}: SKILL.md must keep enabled: false`);
  if (!/^disable-model-invocation: true$/m.test(frontmatter)) throw new Error(`${label}: SKILL.md must keep disable-model-invocation: true`);
  if (!/^  allow_implicit_invocation: false$/m.test(codex)) throw new Error(`${label}: openai.yaml must keep allow_implicit_invocation: false`);
}

export function buildPortal(code: string | undefined, root: string = defaultRoot): string {
  if (!code || !/^[a-z]{2}$/.test(code)) throw new Error("usage: bun run scripts/build-portal.ts <two-letter-code>");
  const skillDir = join(root, "skills", "vertices-search");
  const overlay = join(root, "portal-overlays", code);
  if (!existsSync(join(overlay, "portal.json"))) throw new Error(`no overlay found at portal-overlays/${code}`);
  const config: PortalConfig = JSON.parse(readFileSync(join(overlay, "portal.json"), "utf8"));

  assertExplicitInvocation(skillDir, "standalone skill");

  const out = join(root, "dist", "portals", code, "vertices-search");
  rmSync(out, { recursive: true, force: true });
  mkdirSync(dirname(out), { recursive: true });
  cpSync(skillDir, out, {
    recursive: true,
    filter: (path) => !path.split(sep).includes("node_modules"),
  });
  cpSync(join(overlay, "files"), out, { recursive: true });

  for (const { file, from, to } of config.replace) {
    const path = join(out, file);
    const text = readFileSync(path, "utf8");
    if (text.split(from).length !== 2) throw new Error(`${file}: expected exactly one match for ${JSON.stringify(from)}; the source skill has drifted from the overlay`);
    writeFileSync(path, text.replace(from, () => to));
  }
  for (const { file, source } of config.append) {
    const path = join(out, file);
    writeFileSync(path, readFileSync(path, "utf8") + readFileSync(join(overlay, source), "utf8"));
  }

  assertExplicitInvocation(out, `portal ${code}`);
  return out;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    console.log(`Built ${buildPortal(process.argv[2])}`);
  } catch (error) {
    console.error(`build-portal: ${error instanceof Error ? error.message : error}`);
    process.exit(1);
  }
}
