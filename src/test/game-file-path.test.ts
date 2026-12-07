import { describe, expect, it } from "vitest";
import { isOwnedGameFilePath } from "@/lib/game-file-path";

describe("submission file ownership", () => {
  it("allows the submitter's own safe file", () => {
    expect(isOwnedGameFilePath("member/uuid-game.zip", "member")).toBe(true);
  });
  it("rejects another member's folder", () => {
    expect(isOwnedGameFilePath("other/game.html", "member")).toBe(false);
  });
  it.each(["member/../other/game.html", "member/..", "member/", "member/%2e%2e", "member/game\\file.html"])("rejects unsafe path %s", (path) => {
    expect(isOwnedGameFilePath(path, "member")).toBe(false);
  });
});