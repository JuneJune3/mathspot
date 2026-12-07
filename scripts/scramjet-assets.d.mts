import type { IncomingMessage, ServerResponse } from "node:http";

export declare function createScramjetAssetMiddleware(): (
  req: IncomingMessage,
  res: ServerResponse,
  next: (error?: unknown) => void,
) => const mimeTypes = {
  