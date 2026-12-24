// Package Next's prerendered, hydratable single route and hashed assets in one ESM Worker.
import { build } from "esbuild";
import { readFileSync, readdirSync, mkdirSync, statSync } from "node:fs";
const files = {};
function include(url, path, mime) {
  files[url] = [mime, readFileSync(path).toString("base64")];
}
include("/", ".next/server/app/index.html", "text/html; charset=utf-8");
include("/icon.svg", "app/icon.svg", "image/svg+xml");
const mime = {
  js: "application/javascript",
  css: "text/css",
  png: "image/png",
  svg: "image/svg+xml",
  woff2: "font/woff2",
};
for (const file of readdirSync(".next/static", { recursive: true })) {
  const type = mime[file.split(".").at(-1)];
  if (type && statSync(".next/static/"+file).isFile())
    include(
      "/_next/static/" + file.replaceAll("\\", "/"),
      ".next/static/" + file,
      type,
    );
}
mkdirSync("dist/server", { recursive: true });
await build({
  entryPoints: ["hosting/worker.mjs"],
  format: "esm",
  platform: "browser",
  target: "es2022",
  minify: true,
  bundle: true,
  outfile: "dist/server/index.js",
  define: { STATIC_FILES: JSON.stringify(files) },
});
