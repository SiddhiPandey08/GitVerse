import { useEffect, useMemo, useState } from "react";
import PixelIcon from "../shared/PixelIcons";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { useLocation } from "react-router-dom";
import { getSnapshotFile } from "../../api/repositories";
import useCommits from "../../hooks/useCommits";
import LoadingState from "../common/LoadingState";
import ErrorState from "../common/ErrorState";
import {
  SEEDED_FILE_CONTENTS,
  SEEDED_FILE_CONTENTS_BY_REPO,
  getRepoById,
} from "../../seed/seed";
import { seedDataEnabled } from "../../utils/seedData";

const README_RE = /^readme(\.md|\.markdown|\.txt)?$/i;
const isMarkdown = (name) => /\.(md|markdown)$/i.test(name);
const fileName = (path) => path.split("/").pop();

export function findReadme(files, folder = "") {
  const rank = (name) => (isMarkdown(name) ? 0 : 1);
  return (
    files
      .filter((file) => {
        const path = typeof file === "string" ? file : file.path || file.name;
        const name = fileName(path);
        const parent = path.includes("/") ? path.slice(0, path.lastIndexOf("/")) : "";
        return README_RE.test(name) && parent === folder;
      })
      .map((file) => {
        const path = typeof file === "string" ? file : file.path || file.name;
        return { name: fileName(path), path };
      })
      .sort((a, b) => rank(a.name) - rank(b.name))[0] || null
  );
}

function textFromCode(children) {
  if (children == null) return "";
  if (typeof children === "string") return children;
  if (Array.isArray(children)) return children.map(textFromCode).join("");
  return textFromCode(children?.props?.children);
}

function headingText(children) {
  if (children == null) return "";
  if (typeof children === "string" || typeof children === "number")
    return String(children);
  if (Array.isArray(children)) return children.map(headingText).join("");
  return headingText(children?.props?.children);
}

function slugify(value) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^\w -]/g, "")
    .replace(/\s+/g, "-");
}

function safeUrlTransform(url) {
  if (!url) return "";
  const trimmed = url.trim();
  if (
    /^(https?:|mailto:|tel:)/i.test(trimmed) ||
    trimmed.startsWith("/") ||
    trimmed.startsWith("#")
  ) {
    return trimmed;
  }
  return "";
}

function readmeHeadings(text) {
  return text
    .split("\n")
    .map((line) => {
      const match = line.match(/^(#{1,3})\s+(.+?)\s*#*\s*$/);
      if (!match) return null;
      return {
        level: match[1].length,
        title: match[2].replace(/[`*_~]/g, ""),
        id: slugify(match[2].replace(/[`*_~]/g, "")),
      };
    })
    .filter(Boolean);
}

export default function RepoReadme({
  repoId,
  name,
  description,
  commitsState,
  folderPath,
  canWrite = false,
}) {
  const [state, setState] = useState({ status: "loading" });
  const [tocOpen, setTocOpen] = useState(false);
  const [copyError, setCopyError] = useState("");
  const location = useLocation();
  const sharedCommits = useCommits(repoId, commitsState);
  const commits = sharedCommits?.commits || [];
  const commitsLoading = sharedCommits?.loading;
  const commitsError = sharedCommits?.error;
  const reload = sharedCommits?.reload;
  const params = new URLSearchParams(location.search);
  const selectedPath = params.get("path") || "";
  const requestedSnapshot = params.get("snapshot");
  const folder =
    folderPath ??
    (selectedPath.includes("/")
      ? selectedPath.slice(0, selectedPath.lastIndexOf("/"))
      : "");
  const activeCommit =
    commits.find((commit) =>
      [commit._id, commit.hash].some(
        (value) => String(value || "") === requestedSnapshot,
      ),
    ) ||
    commits.find((commit) => commit.isHead) ||
    [...commits].reverse()[0];

  useEffect(() => {
    let cancelled = false;
    if (commitsLoading) {
      setState({ status: "loading" });
      return undefined;
    }
    if (commitsError) {
      setState({ status: "error", message: commitsError });
      return undefined;
    }

    const loadReadme = async () => {
      try {
        if (!/^[0-9a-fA-F]{24}$/.test(repoId || "") && seedDataEnabled) {
          const seededRepo = getRepoById(repoId);
          const readme = findReadme(seededRepo?.files || [], folder);
          const text =
            readme &&
            (SEEDED_FILE_CONTENTS_BY_REPO?.[seededRepo?._id]?.[readme.path] ||
              SEEDED_FILE_CONTENTS[readme.path] ||
              SEEDED_FILE_CONTENTS[readme.name]);
          if (!cancelled) {
            setState(
              typeof text === "string"
                ? { status: "ready", name: readme.name, text }
                : { status: "none" },
            );
          }
          return;
        }
        if (!/^[0-9a-fA-F]{24}$/.test(repoId || "")) {
          if (!cancelled) setState({ status: "none" });
          return;
        }

        const readme = activeCommit
          ? findReadme(activeCommit.snapshotFiles || [], folder)
          : null;
        if (!readme) {
          if (!cancelled) setState({ status: "none" });
          return;
        }
        const response = await getSnapshotFile(repoId, activeCommit._id, readme.path);
        if (!cancelled) {
          setState({ status: "ready", name: readme.name, text: String(response.data) });
        }
      } catch (error) {
        console.error("Error loading README:", error.response?.data || error.message);
        if (!cancelled) {
          setState({
            status: "error",
            message: error.response?.data?.message || "Couldn't load the README.",
          });
        }
      }
    };

    loadReadme();
    return () => {
      cancelled = true;
    };
  }, [activeCommit, commitsError, commitsLoading, folder, repoId]);

  const headings = useMemo(
    () =>
      state.status === "ready" && isMarkdown(state.name)
        ? readmeHeadings(state.text)
        : [],
    [state],
  );
  const components = useMemo(
    () => ({
      a: ({ href, children }) => (
        <a
          href={href}
          target={/^(https?:|mailto:|tel:)/i.test(href || "") ? "_blank" : undefined}
          rel="noopener noreferrer"
        >
          {children}
        </a>
      ),
      h1: ({ children }) => <h1 id={slugify(headingText(children))}>{children}</h1>,
      h2: ({ children }) => <h2 id={slugify(headingText(children))}>{children}</h2>,
      h3: ({ children }) => <h3 id={slugify(headingText(children))}>{children}</h3>,
      code: ({ className, children }) => <code className={className}>{children}</code>,
      pre: ({ children }) => {
        const text = textFromCode(children);
        return (
          <div className="repo-readme-code-block">
            <button
              type="button"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(text);
                  setCopyError("");
                } catch {
                  setCopyError("Couldn't copy code block.");
                }
              }}
            >
              Copy
            </button>
            <pre>{children}</pre>
          </div>
        );
      },
      img: ({ src, alt }) => <img src={src} alt={alt} style={{ maxWidth: "100%" }} />,
    }),
    [],
  );

  return (
    <section
      className="repo-readme-card"
      id="repo-readme"
      aria-label="Repository README"
    >
      <header className="repo-readme-header">
        <div className="repo-readme-tab">
          <PixelIcon name="file-text" />
          {state.status === "ready" ? state.name : "README"}
        </div>
      </header>

      {state.status === "loading" && (
        <div className="repo-readme-body">
          <LoadingState message="Loading README…" />
        </div>
      )}
      {state.status === "error" && (
        <div className="repo-readme-body">
          <ErrorState message={state.message} onRetry={reload} />
        </div>
      )}
      {state.status === "ready" && (
        <>
          {tocOpen && headings.length > 0 && (
            <nav className="repo-readme-toc" aria-label="README outline">
              <strong>On this page</strong>
              <ul>
                {headings.map((heading, index) => (
                  <li
                    key={`${heading.id}-${index}`}
                    style={{ marginLeft: `${(heading.level - 1) * 10}px` }}
                  >
                    <a href={`#${heading.id}`}>{heading.title}</a>
                  </li>
                ))}
              </ul>
            </nav>
          )}
          {isMarkdown(state.name) ? (
            <div className="repo-readme-body">
              <ReactMarkdown
                remarkPlugins={[remarkGfm]}
                components={components}
                skipHtml
                urlTransform={safeUrlTransform}
              >
                {state.text}
              </ReactMarkdown>
            </div>
          ) : (
            <pre className="repo-readme-body">{state.text}</pre>
          )}
          {copyError && (
            <p className="repo-file-inline-error" role="status">
              {copyError}
            </p>
          )}
        </>
      )}
      {state.status === "none" && (
        <div className="repo-readme-none">
          <h2>{name}</h2>
          <p>{description || "No description provided."}</p>
          <p>Add a README.md to this folder and push it to show it here.</p>
        </div>
      )}
    </section>
  );
}
