import { zipSync } from "fflate";

export const MAX_GAME_UPLOAD_BYTES = 25 * 1024 * 1024;

/** Finds the shallowest index.html, or a single unambiguous HTML entry file. */
export function selectFolderEntry(paths: string[]): string {
  const clean = paths.map((path) => path.replaceAll("\\", "/").replace(/^\.\//, ""));
  const indexes = clean
    .filter((path) => /(^|\/)index\.html?$/i.test(path))
    .sort((a, b) => a.split("/").length - b.split("/").length || a.localeCompare(b));
  if (indexes[0]) return indexes[0];
  const html = clean.filter((path) => /\.html?$/i.test(path));
  if (html.length === 1 && html[0]) return html[0];
  if (html.length > 1) throw new Error("Add an index.html file so the game knows where to start.");
  throw new Error("This folder has no HTML game file.");
}

export async function packageGameFolder(files: File[]): Promise<File> {
  if (!files.length) throw new Error("Choose a game folder.");
  const paths = files.map((file, index) => file.webkitRelativePath || file.name || `file-${index}`);
  const entry = selectFolderEntry(paths);
  const base = entry.split("/").slice(0, -1).join("/");
  const total = files.reduce((sum, file) => sum + file.size, 0);
  if (total > MAX_GAME_UPLOAD_BYTES) throw new Error("That folder is over the 25 MB limit.");

  const archive: Record<string, Uint8Array> = {};
  for (let index = 0; index < files.length; index += 1) {
    const file = files[index];
    const fullPath = paths[index];
    if (!file || !fullPath) continue;
    if (base && !fullPath.startsWith(`${base}/`)) continue;
    let relative = base ? fullPath.slice(base.length + 1) : fullPath;
    const parts = relative.split("/").filter((part) => part && part !== "." && part !== "..");
    relative = parts.join("/");
    if (!relative) continue;
    if (fullPath === entry && !/(^|\/)index\.html?$/i.test(relative)) relative = "index.html";
    archive[relative] = new Uint8Array(await file.arrayBuffer());
  }
  if (!Object.keys(archive).some((path) => /(^|\/)index\.html?$/i.test(path))) {
    throw new Error("The game entry file could not be packaged.");
  }
  const zipped = zipSync(archive, { level: 0 });
  if (zipped.byteLength > MAX_GAME_UPLOAD_BYTES) throw new Error("The zipped folder is over 25 MB.");
  return new File([zipped], "folder-game.zip", { type: "application/zip" });
}
