import { Buffer } from "node:buffer";

// Call only after checking current approval or the caller's current admin role.
export async function readAuthorizedGameFile(path: string): Promise<string> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data, error } = await supabaseAdmin.storage.from("game-files").download(path);
  if (error || !data) throw new Error("That game file is not available.");
  const mime = /\.zip$/i.test(path) ? "application/zip" : "text/html";
  return `data:${mime};base64,${Buffer.from(await data.arrayBuffer()).toString("base64")}`;
}