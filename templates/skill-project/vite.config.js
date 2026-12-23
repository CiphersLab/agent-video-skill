import { defineConfig } from "vite";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const VIRTUAL_ID = "virtual:brand-kits";
const RESOLVED_ID = "\0" + VIRTUAL_ID;
const HEX_RE = /^#[0-9a-fA-F]{6}$/;
const SLUG_RE = /^[a-z0-9][a-z0-9-]{1,40}$/;

/**
 * Locate the repo's shared brand-kits/ folder (saved kits + _presets).
 * Override with BRAND_KITS_DIR when the project lives outside the repo.
 */
function findBrandRoot(start) {
  if (process.env.BRAND_KITS_DIR) return path.resolve(process.env.BRAND_KITS_DIR);
  let dir = start;
  for (let i = 0; i < 8; i++) {
    const cand = path.join(dir, "brand-kits");
    if (fs.existsSync(cand) && fs.statSync(cand).isDirectory()) return cand;
    const up = path.dirname(dir);
    if (up === dir) break;
    dir = up;
  }
  return path.join(ROOT, "brand-kits");
}

const BRAND_ROOT = findBrandRoot(ROOT);

function readKits() {
  const out = [];
  const add = (source, file) => {
    try {
      const kit = JSON.parse(fs.readFileSync(file, "utf8"));
      out.push({ source, slug: kit.slug || path.basename(file, ".json"), kit, path: file });
    } catch (e) {
      console.warn(`[brand-kits] skipping ${file}: ${e.message}`);
    }
  };
  const presets = path.join(BRAND_ROOT, "_presets");
  if (fs.existsSync(presets)) {
    for (const f of fs.readdirSync(presets).filter((f) => f.endsWith(".json")).sort()) {
      add("preset", path.join(presets, f));
    }
  }
  if (fs.existsSync(BRAND_ROOT)) {
    const dirs = fs
      .readdirSync(BRAND_ROOT, { withFileTypes: true })
      .filter((d) => d.isDirectory() && !d.name.startsWith("_"))
      .sort((a, b) => a.name.localeCompare(b.name));
    for (const d of dirs) {
      const f = path.join(BRAND_ROOT, d.name, "brand-kit.json");
      if (fs.existsSync(f)) add("saved", f);
    }
  }
  return out;
}

/** Mirror of tools/brand/brand_kit.py validate_kit — catches bad colours before saving. */
function validateKit(kit) {
  const errs = [];
  const isObj = (v) => v && typeof v === "object" && !Array.isArray(v);
  const hex = (v) => typeof v === "string" && HEX_RE.test(v);
  if (!isObj(kit)) return ["brand kit must be a JSON object"];
  for (const k of ["slug", "name", "palette", "voice", "defaults"]) {
    if (!(k in kit)) errs.push(`missing top-level key '${k}'`);
  }
  if (kit.slug && !SLUG_RE.test(String(kit.slug))) {
    errs.push(`slug '${kit.slug}' must be lowercase letters/digits/hyphen (2-41 chars)`);
  }
  const pal = isObj(kit.palette) ? kit.palette : {};
  const bd = isObj(pal.backdrop) ? pal.backdrop : {};
  const stops = bd.stops;
  if (!(Array.isArray(stops) && stops.length >= 2 && stops.every(hex))) {
    errs.push("palette.backdrop.stops must be a list of >=2 #RRGGBB colours");
  }
  for (const [scene, scStops] of Object.entries(bd.scene_overrides || {})) {
    if (!(Array.isArray(scStops) && scStops.length >= 2 && scStops.every(hex))) {
      errs.push(`palette.backdrop.scene_overrides.${scene} must be a list of >=2 #RRGGBB colours`);
    }
  }
  for (const key of ["primary", "accent", "surface", "ink"]) {
    if (!hex(pal[key])) errs.push(`palette.${key} must be #RRGGBB`);
  }
  const cap = isObj(pal.caption) ? pal.caption : {};
  if (cap.style !== undefined && cap.style !== null && !["pill", "outline", "highlight"].includes(cap.style)) {
    errs.push("palette.caption.style must be pill | outline | highlight");
  }
  for (const key of ["bg", "text", "highlight_bg", "highlight_text", "outline"]) {
    const v = cap[key];
    if (v !== undefined && v !== null && !hex(v)) errs.push(`palette.caption.${key} must be #RRGGBB or null`);
  }
  for (const key of ["text", "highlight_bg", "highlight_text"]) {
    if (!hex(cap[key])) errs.push(`palette.caption.${key} is required (#RRGGBB)`);
  }
  const chat = isObj(pal.chat) ? pal.chat : {};
  for (const key of ["header_from", "header_to", "bubble_out", "bubble_in", "chat_bg", "ink"]) {
    if (!hex(chat[key])) errs.push(`palette.chat.${key} must be #RRGGBB`);
  }
  const voice = isObj(kit.voice) ? kit.voice : {};
  if (!["elevenlabs", "edge-tts", "auto"].includes(voice.provider)) {
    errs.push("voice.provider must be elevenlabs | edge-tts | auto");
  }
  if (voice.provider === "elevenlabs" && voice.voice_id !== undefined && voice.voice_id !== null && typeof voice.voice_id !== "string") {
    errs.push("voice.voice_id must be a string or null");
  }
  const def = isObj(kit.defaults) ? kit.defaults : {};
  if (!["9:16", "16:9", "1:1"].includes(def.aspect_ratio)) {
    errs.push("defaults.aspect_ratio must be 9:16 | 16:9 | 1:1");
  }
  if (typeof def.duration !== "number" || def.duration < 5 || def.duration > 300) {
    errs.push("defaults.duration must be a number of seconds (5-300)");
  }
  if (!["whatsapp", "instagram", "messenger", "web", "sms", "generic"].includes(def.channel_skin)) {
    errs.push("defaults.channel_skin must be whatsapp | instagram | messenger | web | sms | generic");
  }
  if (def.cta_keyword !== undefined && def.cta_keyword !== null && typeof def.cta_keyword !== "string") {
    errs.push("defaults.cta_keyword must be a string");
  }
  return errs;
}

function sendJson(res, status, obj) {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.end(JSON.stringify(obj));
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let data = "";
    req.on("data", (chunk) => {
      data += chunk;
      if (data.length > 2_000_000) {
        reject(new Error("Request body too large"));
        req.destroy();
      }
    });
    req.on("end", () => {
      try {
        resolve(data ? JSON.parse(data) : {});
      } catch (e) {
        reject(new Error("Invalid JSON body"));
      }
    });
    req.on("error", reject);
  });
}

/**
 * Local API used by Stage 5 (preview) — works in `vite` dev and `vite preview`:
 *   GET  /api/brand-kits        list presets + saved kits
 *   POST /api/brand-kits/save   persist brand-kits/<slug>/brand-kit.json (presets are read-only)
 *   POST /api/approve           write approval.json with the approved kit + cut metadata
 */
async function apiMiddleware(req, res, next) {
  const pathname = (req.url || "").split("?")[0];
  if (!pathname.startsWith("/api/")) return next();

  try {
    if (pathname === "/api/brand-kits" && req.method === "GET") {
      return sendJson(res, 200, { ok: true, brandRoot: BRAND_ROOT, kits: readKits() });
    }

    if (pathname === "/api/brand-kits/save" && req.method === "POST") {
      const body = await readJsonBody(req);
      const kit = body && body.kit ? body.kit : body;
      const errs = validateKit(kit);
      if (errs.length) return sendJson(res, 400, { ok: false, error: "Invalid brand kit", details: errs });
      const slug = String(kit.slug);
      if (fs.existsSync(path.join(BRAND_ROOT, "_presets", `${slug}.json`))) {
        return sendJson(res, 409, {
          ok: false,
          error: `'${slug}' is a starter preset (read-only). Choose a new slug such as '${slug}-custom'.`,
        });
      }
      const dir = path.join(BRAND_ROOT, slug);
      const file = path.join(dir, "brand-kit.json");
      fs.mkdirSync(dir, { recursive: true });
      fs.writeFileSync(file, JSON.stringify(kit, null, 2) + "\n");
      return sendJson(res, 200, { ok: true, slug, path: file, kit });
    }

    if (pathname === "/api/approve" && req.method === "POST") {
      const body = await readJsonBody(req);
      const brand = String(body.brand_kit || "");
      if (!SLUG_RE.test(brand)) return sendJson(res, 400, { ok: false, error: "Missing or invalid brand_kit slug" });
      const command = `node scripts/render.mjs --brand=${brand} && npm run encode`;
      const record = {
        approvedAt: new Date().toISOString(),
        brand_kit: brand,
        title: body.title || "",
        resolution: body.resolution || "",
        fps: body.fps || 30,
        duration: body.duration || null,
        command,
      };
      const file = path.join(ROOT, "approval.json");
      fs.writeFileSync(file, JSON.stringify(record, null, 2) + "\n");
      return sendJson(res, 200, { ok: true, path: file, command, approval: record });
    }

    return sendJson(res, 404, { ok: false, error: `Unknown API endpoint: ${req.method} ${pathname}` });
  } catch (e) {
    return sendJson(res, 500, { ok: false, error: e.message || String(e) });
  }
}

function brandKitsPlugin() {
  return {
    name: "skill-brand-kits",
    resolveId(id) {
      if (id === VIRTUAL_ID) return RESOLVED_ID;
      return null;
    },
    load(id) {
      if (id !== RESOLVED_ID) return null;
      const payload = `export const brandRoot = ${JSON.stringify(BRAND_ROOT)};\nexport const kits = ${JSON.stringify(readKits())};\n`;
      return payload;
    },
    configureServer(server) {
      server.middlewares.use(apiMiddleware);
    },
    configurePreviewServer(server) {
      server.middlewares.use(apiMiddleware);
    },
  };
}

export default defineConfig({
  base: "./",
  plugins: [brandKitsPlugin()],
  server: { host: "127.0.0.1", port: 5173 },
  build: { target: "es2022", outDir: "dist", emptyOutDir: true },
});
