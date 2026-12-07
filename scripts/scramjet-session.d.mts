export declare function isScramjetSessionActive(
  sessionId: string,
  config: { url?: string | undefined; key?: string | undefined },
  request?: typeof fetch,
): Promise<boolean>;