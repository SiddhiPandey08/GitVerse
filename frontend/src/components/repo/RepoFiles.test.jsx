import { describe, it, expect } from "vitest";
import { buildFileTree, isSecretLike, resolveRepositoryPath } from "./RepoFiles";

describe("RepoFiles preview protection", () => {
  it.each([".env", ".env.production", "server.pem", "id_rsa", "credentials.p12"])(
    "blocks %s",
    (name) => expect(isSecretLike(name)).toBe(true),
  );

  it("does not block ordinary source files", () => {
    expect(isSecretLike("src/App.jsx")).toBe(false);
  });

  it("preserves nested paths and sorts folders ahead of files", () => {
    const tree = buildFileTree([
      { path: "README.md" },
      { path: "src/z.js" },
      { path: "src/utils/a.js" },
      { path: "assets/logo.svg" },
    ]);

    expect([...tree.folders.keys()]).toEqual(["src", "assets"].sort());
    expect(tree.files.map((file) => file.path)).toEqual(["README.md"]);
    expect([...tree.folders.get("src").folders.keys()]).toEqual(["utils"]);
    expect(tree.folders.get("src").files[0].path).toBe("src/z.js");
  });

  it("distinguishes URL paths for files, folders, and the repository root", () => {
    const files = [
      { path: "README.md" },
      { path: "src/App.jsx" },
      { path: "src/utils/helpers.js" },
    ];

    expect(resolveRepositoryPath(files, "")).toBe("root");
    expect(resolveRepositoryPath(files, "README.md")).toBe("file");
    expect(resolveRepositoryPath(files, "src")).toBe("folder");
    expect(resolveRepositoryPath(files, "missing")).toBe("root");
  });
});
