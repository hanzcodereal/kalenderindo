import { cp, mkdir, rm, writeFile } from "node:fs/promises";
import { build } from "esbuild";
import { pages } from "./src/pages.js";

await rm("dist", { recursive: true, force: true });
await mkdir("dist", { recursive: true });
await cp("public", "dist", { recursive: true });
await build({ entryPoints: ["src/main.ts"], bundle: true, minify: true, format: "esm", outdir: "dist" });
await Promise.all(Object.entries(pages).map(([name, html]) => writeFile(`dist/${name}`, html)));
