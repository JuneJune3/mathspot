/** A submission may reference only one safe filename in its owner's folder. */
export function isOwnedGameFilePath(path: string, owner: string): boolean {
  const parts = path.split("/");
  const filename = parts[1];
  return parts.length === 2 && parts[0] === owner && Boolean(filename) &&
    filename !== "." && filename !== ".." && /^[A-Za-z0-9._-]+$/.test(filename ?? "");
}