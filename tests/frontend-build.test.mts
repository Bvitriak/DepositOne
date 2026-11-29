import assert from "node:assert/strict";
import { readFile, readdir, stat } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";
import { Script } from "node:vm";

const root = fileURLToPath(new URL("../dist/", import.meta.url));

test("every built page loads existing assets and valid classic scripts", async () => {
  const files = await readdir(root, { recursive: true });
  const pages = files.filter((file) => file.endsWith(".html"));
  const scripts = new Set<string>();
  assert.ok(pages.includes("index.html"));

  for (const page of pages) {
    const html = await readFile(path.join(root, page), "utf8");

    for (const match of html.matchAll(/(?:href|src)="(\/(?:assets|css|js|pages)\/[^"#?]+)(?:[?#][^"]*)?"/g)) {
      const [, reference] = match;
      const file = path.join(root, reference);
      assert.ok((await stat(file)).isFile(), page + " references " + reference);
      if (reference.startsWith("/js/")) {
        scripts.add(reference);
      }
    }
  }

  const emitted = files.filter((file) => file.startsWith("js/") && file.endsWith(".js"));
  assert.deepEqual([...scripts].sort(), emitted.map((file) => "/" + file).sort());
  for (const script of scripts) {
    new Script(await readFile(path.join(root, script), "utf8"), { filename: script });
  }
});
