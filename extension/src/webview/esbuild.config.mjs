import { build, context } from "esbuild";
import path from "path";

const isWatch = process.argv.includes("--watch");
const outDir = path.join("src", "webview", "dist");
const entry = path.join("src", "webview", "src", "main.tsx");
const outFile = path.join(outDir, "main.js");

async function copyStyles() {
  const fs = await import("fs/promises");
  await fs.mkdir(outDir, { recursive: true });
  await fs.copyFile(path.join("src", "webview", "src", "styles.css"), path.join(outDir, "styles.css"));
}

async function bundle() {
  const config = {
    entryPoints: [entry],
    outfile: outFile,
    bundle: true,
    minify: !isWatch,
    sourcemap: true,
    platform: "browser",
    format: "iife",
    jsx: "automatic",
    target: ["es2020"],
    logLevel: "info"
  };

  if (isWatch) {
    const ctx = await context(config);
    await ctx.watch();
  } else {
    await build(config);
  }
  await copyStyles();
}

bundle().catch((err) => {
  console.error(err);
  process.exit(1);
});

