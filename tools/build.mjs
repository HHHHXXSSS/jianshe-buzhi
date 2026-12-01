import { cp, mkdir, rm, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { resolve } from "node:path";

const root = resolve(process.cwd());
const dist = resolve(root, "dist");

await rm(dist, { recursive: true, force: true });
await mkdir(dist, { recursive: true });

await cp(resolve(root, "index.html"), resolve(dist, "index.html"));
await cp(resolve(root, "src"), resolve(dist, "src"), { recursive: true });
for (const extra of ["assets", "CREDITS.md"]) {
  const from = resolve(root, extra);
  if (existsSync(from)) {
    await cp(from, resolve(dist, extra), { recursive: true });
  }
}
await writeFile(resolve(dist, ".nojekyll"), "");

console.log("[build] dist/ ready");
