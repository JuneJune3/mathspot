import type { HttpServer } from "vite";

export declare function attachScramjetWebSocket(server: HttpServer, secret: string | undefined): void;
