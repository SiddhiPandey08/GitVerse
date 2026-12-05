

import { describe, expect, it } from "vitest";
import { findReadme } from "./RepoReadme";

describe("RepoReadme selection", () => {
  it("finds the README in the requested folder and prefers Markdown", () => {
    const files = [
      { path: "README.md" },
      { path: "docs/README.txt" },
      { path: "docs/README.md" },
      { path: "docs/guide/README.md" },
    ];

    expect(findReadme(files, "docs")).toEqual({
      name: "README.md",
      path: "docs/README.md",
    });
  });

  it("only picks a root README for the repository root", () => {
    expect(findReadme(["docs/README.md"], "")).toBeNull();
    expect(findReadme(["README.md"], "")).toEqual({
      name: "README.md",
      path: "README.md",
    });
  });
});
