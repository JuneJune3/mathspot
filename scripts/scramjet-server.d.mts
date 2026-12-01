import type { Server } from "node:http";

export declare function attachScramjetWebSocket(server: Server, secret: string | undefined): void;
