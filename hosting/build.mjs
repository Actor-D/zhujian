// Package Next's prerendered, hydratable single route and hashed assets in one ESM Worker.
import { build } from "esbuild";
import { createHash } from "node:crypto";
import { readFileSync, readdirSync, mkdirSync, statSync } from "node:fs";
const files = {};
function include(url, path, mime) {
  files[url] = [mime, readFileSync(path).toString("base64")];
}
include("/icon.svg", "app/icon.svg", "image/svg+xml");
const mime = {
  js: "application/javascript",
  css: "text/css",
  png: "image/png",
  webp: "image/webp",
  svg: "image/svg+xml",
  woff2: "font/woff2",
};
for (const file of readdirSync(".next/static", { recursive: true })) {
  const type = mime[file.split(".").at(-1)];
  if (type && statSync(".next/static/" + file).isFile())
    include(
      "/_next/static/" + file.replaceAll("\\", "/"),
      ".next/static/" + file,
      type,
    );
}
// The hosted demo has one prerendered entry. Load its webpack queue in one
// request, leaving polyfills and lazy chunks (including Studio) untouched.
function bundleEntry(html) {
  const script =
    /<script src="(\/_next\/static\/chunks\/[\w./-]+\.js)"( id="_R_")? async=""><\/script>/g;
  const tags = [...html.matchAll(script)];
  const runtime = tags.at(-1)?.[1];
  if (!runtime?.includes("/webpack-") || !tags.at(-1)[2]) return html;
  const preload =
    '<link rel="preload" as="script" fetchPriority="low" href="' +
    runtime +
    '"/>';
  if (!html.includes(preload)) return html;
  const chunks = tags.map(([, path]) =>
    Buffer.from(files[path][1], "base64").toString(),
  );
  // Leave Next's markup intact if the compiler changes its output format.
  if (!chunks.slice(0, -1).every((js) => js.includes("self.webpackChunk_N_E")))
    return html;
  const entry = chunks.map((js) => "(()=>{" + js + "\n})();").join("\n");
  const hash = createHash("sha256").update(entry).digest("hex").slice(0, 20);
  const url = "/_next/static/chunks/entry-" + hash + ".js";
  files[url] = [mime.js, Buffer.from(entry).toString("base64")];
  return html
    .replace(preload, preload.replace(runtime, url).replace('"low"', '"high"'))
    .replace(script, (tag, path, id) => (id ? tag.replace(path, url) : ""));
}
const home = bundleEntry(readFileSync(".next/server/app/index.html", "utf8"));
files["/"] = ["text/html; charset=utf-8", Buffer.from(home).toString("base64")];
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
