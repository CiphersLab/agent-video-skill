import { GlobalFonts } from "@napi-rs/canvas";
import path from "path";
import os from "os";
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..", "..");
const interDir = path.join(ROOT, "skill-demos", "assets", "fonts");
const reg = (p, alias) => { try { GlobalFonts.registerFromPath(p, alias); } catch (e) { console.error("font fail", p, e.message); } };
reg(path.join(interDir, "Inter-500.ttf"), "Inter5");
reg(path.join(interDir, "Inter-600.ttf"), "Inter6");
reg(path.join(interDir, "Inter-700.ttf"), "Inter7");
reg(path.join(interDir, "Inter-800.ttf"), "Inter8");
reg(path.join(interDir, "Inter-900.ttf"), "Inter9");
const home = os.homedir();
reg(path.join(home, ".local/share/fonts/ArchivoBlack-Regular.ttf"), "Archivo");
reg(path.join(home, ".local/share/fonts/BebasNeue-Regular.ttf"), "Bebas");
reg(path.join(home, ".local/share/fonts/JetBrainsMono-Bold.ttf"), "JBMono");
reg("/usr/share/fonts/truetype/ubuntu/Ubuntu-R.ttf", "Ubuntu4");
reg("/usr/share/fonts/truetype/ubuntu/Ubuntu-M.ttf", "Ubuntu5");
reg("/usr/share/fonts/truetype/ubuntu/Ubuntu-B.ttf", "Ubuntu7");
reg("/usr/share/fonts/truetype/ubuntu/Ubuntu-BI.ttf", "Ubuntu7I");
reg("/usr/share/fonts/truetype/ubuntu/Ubuntu-C.ttf", "UbuntuC");
reg("/usr/share/fonts/truetype/liberation2/LiberationSerif-Bold.ttf", "SerifB");
reg("/usr/share/fonts/truetype/liberation2/LiberationSerif-Regular.ttf", "SerifR");
reg("/usr/share/fonts/truetype/liberation2/LiberationSerif-Italic.ttf", "SerifI");
reg("/usr/share/fonts/truetype/liberation2/LiberationSerif-BoldItalic.ttf", "SerifBI");
reg("/usr/share/fonts/truetype/liberation2/LiberationSans-Regular.ttf", "LSans");
reg("/usr/share/fonts/truetype/liberation2/LiberationSans-Bold.ttf", "LSansB");
reg("/usr/share/fonts/truetype/liberation2/LiberationSans-Italic.ttf", "LSansI");
reg("/usr/share/fonts/truetype/liberation2/LiberationSans-BoldItalic.ttf", "LSansBI");
reg("/usr/share/fonts/truetype/dejavu/DejaVuSansCondensed-Bold.ttf", "CondB");
reg("/usr/share/fonts/truetype/dejavu/DejaVuSansCondensed.ttf", "Cond");
reg("/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf", "Mono");
reg("/usr/share/fonts/truetype/dejavu/DejaVuSansMono-Bold.ttf", "MonoB");
reg("/usr/share/fonts/truetype/tlwg/Purisa-Bold.ttf", "HandB");
reg("/usr/share/fonts/truetype/tlwg/Purisa.ttf", "Hand");
reg("/usr/share/fonts/truetype/tlwg/Purisa-Oblique.ttf", "HandI");
reg("/usr/share/fonts/opentype/malayalam/Chilanka-Regular.otf", "Chilanka");
export function f(weight, size, family = "inter") {
  if (family === "inter") {
    const map = { 500: "Inter5", 600: "Inter6", 700: "Inter7", 800: "Inter8", 900: "Inter9" };
    return `${size}px ${map[weight] || "Inter7"}`;
  }
  return `${size}px ${family}`;
}
