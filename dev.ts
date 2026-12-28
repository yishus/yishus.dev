import fs from "node:fs";
import path from "node:path";
import { build } from "./build";

const distPath = path.join(import.meta.dir, "dist");
const srcPath = path.join(import.meta.dir, "src");
const port = Number(process.env.PORT || 3000);

await build();

let rebuildTimer: ReturnType<typeof setTimeout> | undefined;
const scheduleRebuild = () => {
  clearTimeout(rebuildTimer);
  rebuildTimer = setTimeout(async () => {
    try {
      await build();
    } catch (err) {
      console.error("Build failed:", err);
    }
  }, 150);
};

fs.watch(srcPath, { recursive: true }, scheduleRebuild);

const resolveFile = (pathname: string): string | null => {
  const normalized = path
    .normalize(decodeURIComponent(pathname))
    .replace(/^(\.\.(\/|\\|$))+/, "");

  const candidates = [
    path.join(distPath, normalized),
    path.join(distPath, normalized, "index.html"),
    path.join(distPath, `${normalized}.html`),
  ];

  for (const candidate of candidates) {
    if (
      candidate.startsWith(distPath) &&
      fs.existsSync(candidate) &&
      fs.statSync(candidate).isFile()
    ) {
      return candidate;
    }
  }

  return null;
};

const server = Bun.serve({
  port,
  fetch(req) {
    const url = new URL(req.url);
    const filePath = resolveFile(url.pathname);

    if (filePath) {
      return new Response(Bun.file(filePath));
    }

    const notFoundPath = path.join(distPath, "404.html");
    return new Response(Bun.file(notFoundPath), {
      status: 404,
      headers: { "Content-Type": "text/html; charset=utf-8" },
    });
  },
});

console.log(`Dev server running at http://localhost:${server.port}`);
