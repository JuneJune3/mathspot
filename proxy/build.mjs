import { cpSync, mkdirSync } from "fs";
import { dirname, join } from "path";
import { fileURLToPath } from "url";
import { createRequire } from "module";

const __dirname = dirname(fileURLToPath(import.meta.url));
const require = createRequire(import.meta.url);
const dist = join(__dirname, "dist");

mkdirSync(dist, { recursive: true });

// Copy public/ folder to dist/
cpSync(join(__dirname, "public"), dist, { recursive: true });

// Copy Ultraviolet files
const uvPath = dirname(require.resolve("@titaniumnetwork-dev/ultraviolet/sw.js"));
const uvFiles = ["sw.js", "uv.bundle.js", "uv.config.js", "uv.handler.js", "uv.sw.js", "uv.client.js"];
mkdirSync(join(dist, "uv"), { recursive: true });
for (const f of uvFiles) {
  try { cpSync(join(uvPath, f), join(dist, "uv", f)); } catch {}
}

// Copy Epoxy transport
try {
  const epoxyDir = dirname(require.resolve("@mercuryworkshop/epoxy-transport/index.mjs"));
  cpSync(epoxyDir, join(dist, "epoxy"), { recursive: true });
} catch {
  cpSync(join(__dirname, "node_modules", "@mercuryworkshop", "epoxy-transport"), join(dist, "epoxy"), { recursive: true });
}

// Copy BareMux
try {
  const bmDir = dirname(require.resolve("@mercuryworkshop/bare-mux/index.mjs"));
  cpSync(bmDir, join(dist, "baremux"), { recursive: true });
} catch {
  cpSync(join(__dirname, "node_modules", "@mercuryworkshop", "bare-mux"), join(dist, "baremux"), { recursive: true });
}

console.log("Build complete → dist/");
