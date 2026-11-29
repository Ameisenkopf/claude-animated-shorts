// usage: node scripts/render.mjs <out.mp4> [scale] [from-to] [concurrency]
import { bundle } from "@remotion/bundler";
import { renderMedia, selectComposition } from "@remotion/renderer";
import path from "node:path";
const [out, scale = "1", range, conc = "2"] = process.argv.slice(2);
const browserExecutable = process.env.CHROME;
const chromiumOptions = { gl: "swangle" };
const serveUrl = await bundle({ entryPoint: path.resolve("src/index.ts"), publicDir: path.resolve("public") });
const composition = await selectComposition({ serveUrl, id: "BonesShort", chromiumOptions, browserExecutable });
const frameRange = range ? range.split("-").map(Number) : null;
let last = 0;
await renderMedia({ composition, serveUrl, codec: "h264", crf: 16, outputLocation: out, scale: Number(scale), chromiumOptions, browserExecutable,
  concurrency: Number(conc), frameRange, timeoutInMilliseconds: 300000, muted: true,
  onProgress: ({ renderedFrames }) => { const n = Date.now(); if (n - last > 30000) { last = n; console.log(new Date().toISOString(), "frames", renderedFrames); } } });
console.log("done", out);
