// Shared headless-browser + Vite-server helpers for render.mjs / qa.mjs.
import fs from "node:fs";
import net from "node:net";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const PROJECT_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");

/** Read `--name=value` or `--name` from process.argv. */
export function getArg(name, fallback = null) {
  const prefix = `--${name}=`;
  const hit = process.argv.slice(2).find((a) => a === `--${name}` || a.startsWith(prefix));
  if (!hit) return fallback;
  if (hit === `--${name}`) return true;
  return hit.slice(prefix.length);
}

export function readProject() {
  return JSON.parse(fs.readFileSync(path.join(PROJECT_ROOT, "project.json"), "utf8"));
}

export function parseResolution(project) {
  const m = String(project.resolution || "").match(/(\d+)\s*[x×]\s*(\d+)/i);
  if (m) return { W: Number(m[1]), H: Number(m[2]) };
  const ratio = project.aspect_ratio || "9:16";
  if (ratio === "16:9") return { W: 1920, H: 1080 };
  if (ratio === "1:1") return { W: 1080, H: 1080 };
  return { W: 1080, H: 1920 };
}

export function slugify(str) {
  return (
    String(str || "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 48) || "video"
  );
}

export function decodeDataUrl(dataUrl) {
  const idx = String(dataUrl || "").indexOf(",");
  if (idx < 0) throw new Error("Expected a data URL from window.captureFrame/captureAt");
  return Buffer.from(dataUrl.slice(idx + 1), "base64");
}

export function findChrome() {
  const candidates = [
    process.env.CHROME_PATH,
    "/usr/bin/google-chrome",
    "/usr/bin/google-chrome-stable",
    "/usr/bin/chromium",
    "/usr/bin/chromium-browser",
    "/snap/bin/chromium",
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "/Applications/Chromium.app/Contents/MacOS/Chromium",
    "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
    "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe",
  ].filter(Boolean);
  for (const file of candidates) {
    if (fs.existsSync(file)) return file;
  }
  return null;
}

async function loadPlaywright() {
  for (const name of ["playwright-core", "playwright"]) {
    try {
      const mod = await import(name);
      return mod.chromium ? mod : mod.default;
    } catch {
      // try the next module name
    }
  }
  throw new Error("No browser automation found — run `npm install` (installs playwright-core).");
}

export async function launchBrowser() {
  const { chromium } = await loadPlaywright();
  const executablePath = findChrome();
  const options = {
    headless: true,
    args: [
      "--no-sandbox",
      "--disable-dev-shm-usage",
      "--force-color-profile=srgb",
      "--hide-scrollbars",
      "--mute-audio",
    ],
  };
  if (executablePath) options.executablePath = executablePath;
  return chromium.launch(options);
}

function getFreePort() {
  return new Promise((resolve, reject) => {
    const srv = net.createServer();
    srv.unref();
    srv.on("error", reject);
    srv.listen(0, "127.0.0.1", () => {
      const { port } = srv.address();
      srv.close(() => resolve(port));
    });
  });
}

export async function startServer() {
  const { createServer } = await import("vite");
  const port = await getFreePort();
  const server = await createServer({
    root: PROJECT_ROOT,
    logLevel: "error",
    server: { host: "127.0.0.1", port, strictPort: true },
  });
  await server.listen();
  return { server, url: `http://127.0.0.1:${port}` };
}

export async function openApp(browser, { url, brand = null, render = false, width = 1440, height = 1000 }) {
  const page = await browser.newPage({
    viewport: {
      width: Math.max(320, Math.min(width, 1600)),
      height: Math.max(400, Math.min(height, 1400)),
    },
    deviceScaleFactor: 1,
  });
  const errors = [];
  page.on("console", (msg) => {
    if (msg.type() === "error") errors.push(`console: ${msg.text()}`);
  });
  page.on("pageerror", (err) => errors.push(`pageerror: ${err.message}`));
  const qs = new URLSearchParams();
  if (render) qs.set("render", "1");
  if (brand) qs.set("brand", brand);
  const target = `${url}/?${qs.toString()}`;
  await page.goto(target, { waitUntil: "load" });
  await page.waitForFunction(() => window.__APP_READY === true || window.__APP_ERROR, null, { timeout: 30000 });
  const bootError = await page.evaluate(() => window.__APP_ERROR || null);
  if (bootError) {
    await page.close();
    throw new Error(`App failed to boot: ${bootError}`);
  }
  await page.waitForTimeout(120);
  return { page, errors };
}
