// Preloads real image assets from assets/images/ before the first frame so
// the stage stays fully deterministic and offline during capture.
//
// Optional manifest: assets/images/images.json — either an array, { "images": [...] }
// or { "<id>": "file.jpg" }. Each entry: { id, file, role?, focus?, beat? }.
// Images are addressable by id and by basename (without extension) via state.images.

const imageModules = import.meta.glob("../assets/images/*.{png,jpg,jpeg,webp,PNG,JPG,JPEG,WEBP}", {
  eager: true,
  query: "?url",
  import: "default",
});
const manifestModules = import.meta.glob("../assets/images/images.json", {
  eager: true,
  import: "default",
});

function normalizeManifest(raw) {
  if (!raw) return [];
  let list = [];
  if (Array.isArray(raw)) list = raw;
  else if (Array.isArray(raw.images)) list = raw.images;
  else if (typeof raw === "object") {
    list = Object.entries(raw).map(([id, v]) => (typeof v === "string" ? { id, file: v } : { id, ...v }));
  }
  return list.filter((e) => e && (e.file || e.id));
}

export async function loadImages() {
  const images = {};
  const loaded = [];
  const errors = [];
  const manifestRaw = Object.values(manifestModules)[0] || null;
  const manifest = normalizeManifest(manifestRaw);
  const idByFile = new Map();
  for (const entry of manifest) {
    if (entry.file) idByFile.set(String(entry.file).replace(/^.*\//, ""), entry.id || entry.file);
  }
  for (const [modulePath, url] of Object.entries(imageModules)) {
    const file = modulePath.split("/").pop();
    if (file === "images.json") continue;
    const base = file.replace(/\.[a-z0-9]+$/i, "");
    const id = idByFile.get(file) || base;
    try {
      const img = new Image();
      img.decoding = "sync";
      img.src = url;
      if (typeof img.decode === "function") {
        await img.decode();
      } else {
        await new Promise((res, rej) => {
          img.onload = res;
          img.onerror = () => rej(new Error("image load failed"));
        });
      }
      if (img.naturalWidth > 0) {
        images[id] = img;
        images[base] = img;
        loaded.push({ id, file, width: img.naturalWidth, height: img.naturalHeight });
      } else {
        errors.push({ file, error: "decoded with zero width" });
      }
    } catch (e) {
      errors.push({ file, error: String(e?.message || e) });
    }
  }
  return {
    images,
    manifest,
    summary: { manifest: manifest.length, loaded, errors },
  };
}
