import { cp, mkdir, rm } from "node:fs/promises";

const root = new URL("../", import.meta.url);
const output = new URL("dist/", root);
await rm(output, { recursive: true, force: true });
await mkdir(output);
await Promise.all(
  ["index.html", "assets", "css", "pages"].map((entry) =>
    cp(new URL("frontend/" + entry, root), new URL(entry, output), { recursive: true }),
  ),
);
