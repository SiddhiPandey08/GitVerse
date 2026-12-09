import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { useLocation, useNavigate } from "react-router-dom";
import hljs from "highlight.js/lib/core";
import javascript from "highlight.js/lib/languages/javascript";
import typescript from "highlight.js/lib/languages/typescript";
import xml from "highlight.js/lib/languages/xml";
import css from "highlight.js/lib/languages/css";
import json from "highlight.js/lib/languages/json";
import python from "highlight.js/lib/languages/python";
import java from "highlight.js/lib/languages/java";
import bash from "highlight.js/lib/languages/bash";
import markdown from "highlight.js/lib/languages/markdown";
import { getSnapshotFile } from "../../api/repositories";
import {
  SEEDED_FILE_CONTENTS,
  SEEDED_FILE_CONTENTS_BY_REPO,
  getRepoById,
} from "../../seed/seed";
import { seedDataEnabled } from "../../utils/seedData";
import useRepository from "../../hooks/useRepository";
import useCommits from "../../hooks/useCommits";
import ErrorState from "../common/ErrorState";
import LoadingState from "../common/LoadingState";
import PixelIcon from "../shared/PixelIcons";
import RepoReadme from "./RepoReadme";
import {
  cloneCommand,
  copyToClipboard,
  initCommands,
  SETUP_NOTE,
} from "../../utils/cliCommands";
import "./RepoFiles.css";

hljs.registerLanguage("javascript", javascript);
hljs.registerLanguage("typescript", typescript);
hljs.registerLanguage("xml", xml);
hljs.registerLanguage("css", css);
hljs.registerLanguage("json", json);
hljs.registerLanguage("python", python);
hljs.registerLanguage("java", java);
hljs.registerLanguage("bash", bash);
hljs.registerLanguage("markdown", markdown);

const [setupNoteBefore, setupNoteCommand, setupNoteAfter] = SETUP_NOTE.split("`");

const MAX_PREVIEW_BYTES = 1024 * 1024;
const SECRET_FILE_RE =
  /(^|\/)(\.env(\..*)?|.*\.(pem|key|p12|pfx|crt|cer)|id_(rsa|dsa|ecdsa)|authorized_keys)$/i;
const FILE_SIZES = {
  "README.md": 418,
  "editor.jsx": 612,
  "tags.js": 245,
  "server.js": 730,
  "listings.js": 512,
  "review.js": 320,
  "peer.js": 890,
  ".gitignore": 64,
  "BinarySearch.java": 1200,
  "LinkedList.java": 1800,
  "Graph.java": 2400,
  "Dijkstra.java": 3100,
  "login.js": 940,
  "push.js": 1500,
  "pull.js": 1300,
};
const TEXT_EXTENSIONS = new Set([
  "txt",
  "md",
  "markdown",
  "json",
  "js",
  "jsx",
  "ts",
  "tsx",
  "css",
  "scss",
  "html",
  "xml",
  "yml",
  "yaml",
  "toml",
  "ini",
  "env",
  "csv",
  "log",
  "sh",
  "bat",
  "py",
  "java",
  "c",
  "h",
  "cpp",
  "hpp",
  "cs",
  "go",
  "rs",
  "rb",
  "php",
  "sql",
  "gitignore",
]);
const LANGUAGE_BY_EXTENSION = {
  js: "javascript",
  jsx: "javascript",
  ts: "typescript",
  tsx: "typescript",
  html: "xml",
  svg: "xml",
  css: "css",
  scss: "css",
  json: "json",
  py: "python",
  java: "java",
  sh: "bash",
  md: "markdown",
  markdown: "markdown",
};

const normalizePath = (file) =>
  typeof file === "string" ? file : file?.path || file?.name || "";

const normalizeFiles = (files = []) =>
  files
    .map((file) => ({
      path: normalizePath(file),
      size: file && typeof file === "object" ? file.size : undefined,
    }))
    .filter((file) => file.path)
    .sort((a, b) => a.path.localeCompare(b.path));

export function resolveRepositoryPath(files, requestedPath) {
  if (!requestedPath) return "root";
  const paths = files.map(normalizePath);
  if (paths.includes(requestedPath)) return "file";
  if (paths.some((path) => path.startsWith(`${requestedPath}/`))) return "folder";
  return "root";
}

export function buildFileTree(files) {
  const root = { name: "", path: "", folders: new Map(), files: [] };
  for (const file of normalizeFiles(files)) {
    const parts = file.path.split("/").filter(Boolean);
    if (!parts.length) continue;
    let node = root;
    parts.slice(0, -1).forEach((part, index) => {
      if (!node.folders.has(part)) {
        node.folders.set(part, {
          name: part,
          path: parts.slice(0, index + 1).join("/"),
          folders: new Map(),
          files: [],
        });
      }
      node = node.folders.get(part);
    });
    node.files.push({ ...file, name: parts[parts.length - 1] });
  }
  const sortNode = (node) => {
    node.files.sort((a, b) => a.name.localeCompare(b.name));
    [...node.folders.values()].forEach(sortNode);
  };
  sortNode(root);
  return root;
}

export function isSecretLike(name) {
  return SECRET_FILE_RE.test(name);
}

function isTextLike(name) {
  const extension = name.split(".").pop().toLowerCase();
  return !name.includes(".") || TEXT_EXTENSIONS.has(extension);
}

function fileIcon(path) {
  const extension = path.split(".").pop().toLowerCase();
  if (["js", "jsx", "ts", "tsx"].includes(extension))
    return <PixelIcon name="file-code" />;
  if (["md", "markdown", "txt"].includes(extension))
    return <PixelIcon name="file-text" />;
  if (["png", "jpg", "jpeg", "gif", "svg", "webp"].includes(extension))
    return <PixelIcon name="image" />;
  if (["java", "py", "go", "rs", "c", "cpp", "cs"].includes(extension))
    return <PixelIcon name="file-code" />;
  if (["json", "yml", "yaml", "toml"].includes(extension))
    return <PixelIcon name="settings" />;
  return <PixelIcon name="file" />;
}

function formatFileSize(size) {
  if (!Number.isFinite(size) || size < 0) return "—";
  if (size < 1024) return `${size} B`;
  if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)} KB`;
  return `${(size / (1024 * 1024)).toFixed(1)} MB`;
}

function relativeTime(value) {
  if (!value) return "time unavailable";
  const seconds = Math.round((new Date(value).getTime() - Date.now()) / 1000);
  if (!Number.isFinite(seconds)) return "time unavailable";
  const units = [
    ["year", 31536000],
    ["month", 2592000],
    ["week", 604800],
    ["day", 86400],
    ["hour", 3600],
    ["minute", 60],
  ];
  const [unit, size] = units.find(([, unitSize]) => Math.abs(seconds) >= unitSize) || [
    "second",
    1,
  ];
  return new Intl.RelativeTimeFormat(undefined, { numeric: "auto" }).format(
    Math.round(seconds / size),
    unit,
  );
}

function snapshotCommit(commits, reference) {
  if (reference) {
    const selected = commits.find((commit) =>
      [commit._id, commit.hash].some((value) => String(value || "") === reference),
    );
    if (selected) return selected;
  }
  return commits.find((commit) => commit.isHead) || [...commits].reverse()[0] || null;
}

function fileSnapshot(commit, fallbackFiles) {
  return normalizeFiles(
    Array.isArray(commit?.snapshotFiles) ? commit.snapshotFiles : fallbackFiles,
  );
}

function changedFilePath(file) {
  return typeof file === "string" ? file : file?.path || "";
}

function fuzzyScore(value, query) {
  const haystack = value.toLowerCase();
  const needle = query.toLowerCase();
  let cursor = 0;
  let score = 0;
  let previous = -1;
  for (const character of needle) {
    const index = haystack.indexOf(character, cursor);
    if (index < 0) return Number.POSITIVE_INFINITY;
    score += index - cursor + (previous >= 0 && index === previous + 1 ? -1 : 0);
    previous = index;
    cursor = index + 1;
  }
  return score + haystack.length * 0.001;
}

function GoToFile({ files, onSelect, inputRef }) {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const results = useMemo(() => {
    const trimmed = query.trim();
    return (
      trimmed
        ? files
            .map((file) => ({ ...file, score: fuzzyScore(file.path, trimmed) }))
            .filter((file) => Number.isFinite(file.score))
            .sort((a, b) => a.score - b.score || a.path.localeCompare(b.path))
        : []
    ).slice(0, 8);
  }, [files, query]);

  const select = (path) => {
    setOpen(false);
    setQuery("");
    onSelect(path);
  };

  return (
    <div className="repo-go-to-file">
      <label className="repo-go-to-input">
        <span aria-hidden="true">⌕</span>
        <input
          ref={inputRef}
          value={query}
          onFocus={() => setOpen(true)}
          onChange={(event) => {
            setQuery(event.target.value);
            setOpen(true);
          }}
          onKeyDown={(event) => {
            if (event.key === "Escape") {
              setOpen(false);
              event.currentTarget.blur();
            } else if (event.key === "Enter" && results[0]) {
              event.preventDefault();
              select(results[0].path);
            } else if (event.key === "ArrowDown" && results[0]) {
              event.preventDefault();
              event.currentTarget.parentElement.nextElementSibling
                ?.querySelector("button")
                ?.focus();
            }
          }}
          placeholder="Go to file"
          aria-label="Go to file"
          aria-expanded={open && results.length > 0}
          aria-autocomplete="list"
        />
      </label>
      {open && results.length > 0 && (
        <div className="repo-go-to-results" role="listbox" aria-label="Matching files">
          {results.map((file) => (
            <button
              type="button"
              role="option"
              aria-selected="false"
              key={file.path}
              onClick={() => select(file.path)}
              onKeyDown={(event) => {
                if (event.key === "Escape") {
                  setOpen(false);
                  inputRef?.current?.focus();
                } else if (event.key === "ArrowDown") {
                  event.preventDefault();
                  event.currentTarget.nextElementSibling?.focus();
                } else if (event.key === "ArrowUp") {
                  event.preventDefault();
                  if (event.currentTarget.previousElementSibling) {
                    event.currentTarget.previousElementSibling.focus();
                  } else {
                    inputRef?.current?.focus();
                  }
                }
              }}
            >
              <span>{fileIcon(file.path)}</span>
              <span>{file.path}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function Avatar({ author, fallback = "?" }) {
  if (author?.avatar) {
    return <img className="repo-commit-avatar" src={author.avatar} alt="" />;
  }
  const initial = (author?.username || fallback || "?").slice(0, 1).toUpperCase();
  return (
    <span className="repo-commit-avatar repo-commit-avatar-fallback">{initial}</span>
  );
}

function getLastTouchCommit(commits, path, isFolder = false) {
  return [...commits]
    .sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0))
    .find((commit) =>
      [...(commit.changedFiles || []), ...(commit.files || [])].some((file) => {
        const changedPath = changedFilePath(file);
        return isFolder
          ? changedPath === path || changedPath.startsWith(`${path}/`)
          : changedPath === path || changedPath.endsWith(`/${path}`);
      }),
    );
}

function getDirectoryEntries(files, folderPath) {
  const prefix = folderPath ? `${folderPath}/` : "";
  const folders = new Map();
  const directFiles = [];
  for (const file of files) {
    if (folderPath && !file.path.startsWith(prefix)) continue;
    const relative = folderPath ? file.path.slice(prefix.length) : file.path;
    const separator = relative.indexOf("/");
    if (separator >= 0) {
      const name = relative.slice(0, separator);
      const path = folderPath ? `${folderPath}/${name}` : name;
      if (!folders.has(path)) folders.set(path, { name, path, type: "folder" });
    } else {
      directFiles.push({ ...file, name: relative, type: "file" });
    }
  }
  return [
    ...[...folders.values()].sort((a, b) => a.name.localeCompare(b.name)),
    ...directFiles.sort((a, b) => a.name.localeCompare(b.name)),
  ];
}

function FileTree({ node, activePath, openFolders, setOpenFolders, onSelect }) {
  let index = 0;
  const renderNode = (current, depth = 0) => {
    const folders = [...current.folders.values()].sort((a, b) =>
      a.name.localeCompare(b.name),
    );
    const files = [...current.files].sort((a, b) => a.name.localeCompare(b.name));
    return (
      <>
        {folders.map((folder) => {
          const itemIndex = index++;
          const expanded = openFolders.has(folder.path);
          return (
            <div key={folder.path}>
              <button
                type="button"
                className="repo-tree-folder"
                style={{ paddingLeft: `${10 + depth * 14}px` }}
                data-tree-index={itemIndex}
                aria-expanded={expanded}
                onClick={() =>
                  setOpenFolders((currentFolders) => {
                    const next = new Set(currentFolders);
                    if (next.has(folder.path)) next.delete(folder.path);
                    else next.add(folder.path);
                    return next;
                  })
                }
              >
                <span className="repo-tree-chevron">
                  <PixelIcon
                    name={expanded ? "chevron-down" : "chevron-right"}
                    size={12}
                  />
                </span>
                <PixelIcon name="folder" />
                <span>{folder.name}</span>
              </button>
              {expanded && renderNode(folder, depth + 1)}
            </div>
          );
        })}
        {files.map((file) => {
          const itemIndex = index++;
          const selected = activePath === file.path;
          return (
            <button
              type="button"
              key={file.path}
              className={`repo-tree-file${selected ? " is-selected" : ""}`}
              style={{ paddingLeft: `${28 + depth * 14}px` }}
              data-tree-index={itemIndex}
              aria-current={selected ? "page" : undefined}
              onClick={() => onSelect(file.path)}
            >
              <span aria-hidden="true">{fileIcon(file.path)}</span>
              <span>{file.name}</span>
            </button>
          );
        })}
      </>
    );
  };
  return renderNode(node);
}

function MarkdownFilePreview({ content }) {
  return (
    <article className="repo-markdown-preview">
      <ReactMarkdown remarkPlugins={[remarkGfm]} skipHtml>
        {content}
      </ReactMarkdown>
    </article>
  );
}

export default function RepoFiles({
  repoId,
  repoData,
  commitsState,
  canWrite = false,
}) {
  const navigate = useNavigate();
  const location = useLocation();
  const repositoryState = useRepository(repoId);
  const resolvedCommitsState = useCommits(repoId, commitsState);
  const seedRepo = seedDataEnabled ? getRepoById(repoId) : null;
  const repo = repoData || repositoryState.data || seedRepo;
  const cloneCmd = cloneCommand(repoId);
  const initSteps = initCommands(repoId);
  const activeCommitsState = commitsState || resolvedCommitsState;
  const commits = activeCommitsState?.commits || [];
  const search = new URLSearchParams(location.search);
  const requestedCommit = search.get("snapshot");
  const requestedPath = search.get("path") || "";
  const activeCommit = snapshotCommit(commits, requestedCommit);
  const latestCommit =
    commits.find((commit) => commit.isHead) || [...commits].reverse()[0] || null;
  const availableFiles = fileSnapshot(activeCommit, repo?.files || []);
  const pathKind = resolveRepositoryPath(availableFiles, requestedPath);
  const isFileView = pathKind === "file";
  const selectedFile = isFileView
    ? availableFiles.find((file) => file.path === requestedPath)
    : null;
  const selectedFilePath = selectedFile?.path;
  const activeSnapshotRef = String(activeCommit?._id || activeCommit?.hash || "");
  const repoBasePath = `/repositories/${repoId}`;
  const commitsHref = `${repoBasePath}/commits`;
  const finderRef = useRef(null);
  const [cloneOpen, setCloneOpen] = useState(false);
  const [cloneCopied, setCloneCopied] = useState(false);
  const [copiedInitStep, setCopiedInitStep] = useState(-1);
  const [treeCollapsed, setTreeCollapsed] = useState(false);
  const [mobileTreeOpen, setMobileTreeOpen] = useState(false);
  const [openFolders, setOpenFolders] = useState(() => new Set());
  const [content, setContent] = useState("");
  const [contentStatus, setContentStatus] = useState("idle");
  const [contentError, setContentError] = useState("");
  const [fileActionError, setFileActionError] = useState("");
  const [markdownMode, setMarkdownMode] = useState("code");
  const [wrapLines, setWrapLines] = useState(false);
  const [selectedLines, setSelectedLines] = useState("");
  const [copied, setCopied] = useState(false);
  const [copiedPath, setCopiedPath] = useState(false);
  const firstLineRef = useRef(null);
  const treeRef = useRef(null);

  const navigateToPath = useCallback(
    (path, snapshotRef = activeSnapshotRef) => {
      const params = new URLSearchParams(location.search);
      params.delete("path");
      params.delete("snapshot");
      if (path) params.set("path", path);
      if (snapshotRef) {
        const selectedRef =
          typeof snapshotRef === "string"
            ? snapshotRef
            : snapshotRef.hash || snapshotRef._id;
        if (selectedRef) params.set("snapshot", selectedRef);
      }
      navigate(
        { pathname: location.pathname, search: params.toString(), hash: "" },
        { replace: true },
      );
    },
    [activeSnapshotRef, location.pathname, location.search, navigate],
  );

  const changeSnapshot = (commit) => {
    const snapshotFiles = fileSnapshot(commit, repo?.files || []);
    const preservedPath =
      resolveRepositoryPath(snapshotFiles, requestedPath) !== "root"
        ? requestedPath
        : "";
    navigateToPath(preservedPath, commit?.hash || commit?._id || "");
  };

  useEffect(() => {
    if (activeCommitsState?.loading) return;
    if (requestedPath && pathKind === "root") {
      navigateToPath("", activeCommit);
      return;
    }
    if (
      requestedCommit &&
      activeCommit &&
      ![activeCommit._id, activeCommit.hash].some(
        (value) => String(value || "") === requestedCommit,
      )
    ) {
      navigateToPath(pathKind === "root" ? "" : requestedPath, activeCommit);
    }
  }, [
    activeCommit,
    activeCommitsState?.loading,
    navigateToPath,
    pathKind,
    requestedCommit,
    requestedPath,
  ]);

  useEffect(() => {
    const handleShortcut = (event) => {
      const target = event.target;
      const editing =
        target instanceof HTMLElement &&
        (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName));
      if (
        event.key.toLowerCase() === "t" &&
        !event.metaKey &&
        !event.ctrlKey &&
        !event.altKey &&
        !editing
      ) {
        event.preventDefault();
        if (isFileView && treeCollapsed) setTreeCollapsed(false);
        if (isFileView && window.matchMedia("(max-width: 900px)").matches) {
          setMobileTreeOpen(true);
        }
        window.requestAnimationFrame(() => finderRef.current?.focus());
      }
      if (event.key === "Escape") {
        setCloneOpen(false);
        setMobileTreeOpen(false);
        document.querySelectorAll(".repo-file-more-menu[open]").forEach((menu) => {
          menu.open = false;
        });
      }
    };
    window.addEventListener("keydown", handleShortcut);
    return () => window.removeEventListener("keydown", handleShortcut);
  }, [isFileView, treeCollapsed]);

  useEffect(() => {
    if (!selectedFilePath) {
      setContent("");
      setContentStatus("idle");
      setContentError("");
      setSelectedLines("");
      return undefined;
    }
    let cancelled = false;
    const load = async () => {
      setContentStatus("loading");
      setContent("");
      setContentError("");
      const name = selectedFilePath.split("/").pop();
      if (isSecretLike(selectedFilePath)) {
        setContentError("Preview is disabled for secret-like files.");
        setContentStatus("error");
        return;
      }
      if (!isTextLike(name)) {
        setContentError("This binary file type cannot be rendered as text.");
        setContentStatus("error");
        return;
      }
      if (!/^[0-9a-fA-F]{24}$/.test(repoId || "") && seedDataEnabled) {
        const seeded =
          SEEDED_FILE_CONTENTS_BY_REPO?.[repoId]?.[selectedFilePath] ??
          SEEDED_FILE_CONTENTS[selectedFilePath] ??
          SEEDED_FILE_CONTENTS[name];
        if (typeof seeded === "string") {
          setContent(seeded);
          setContentStatus("ready");
        } else {
          setContentError("No preview content is available for this demo file yet.");
          setContentStatus("error");
        }
        return;
      }
      if (!/^[0-9a-fA-F]{24}$/.test(repoId || "")) {
        setContentError("Repository not found.");
        setContentStatus("error");
        return;
      }
      if (!activeCommit?._id) {
        setContentError("No commit snapshot is available for this file.");
        setContentStatus("error");
        return;
      }
      try {
        const response = await getSnapshotFile(
          repoId,
          activeCommit._id,
          selectedFilePath,
        );
        const text = typeof response.data === "string" ? response.data : "";
        if (cancelled) return;
        if (new Blob([text]).size > MAX_PREVIEW_BYTES) {
          setContentError("This file is too large to preview.");
          setContentStatus("error");
        } else if (text.includes("\u0000")) {
          setContentError("This file appears to be binary and cannot be previewed.");
          setContentStatus("error");
        } else {
          setContent(text);
          setContentStatus("ready");
        }
      } catch (error) {
        if (cancelled) return;
        setContentError(
          error.response?.data?.message || error.message || "Couldn't load the file.",
        );
        setContentStatus("error");
      }
    };
    load();
    return () => {
      cancelled = true;
    };
  }, [activeSnapshotRef, activeCommit?._id, repoId, selectedFilePath]);

  useEffect(() => {
    if (!selectedFile?.path.includes("/")) return;
    const parents = selectedFile.path
      .split("/")
      .slice(0, -1)
      .map((_, index, parts) => parts.slice(0, index + 1).join("/"));
    setOpenFolders((current) => new Set([...current, ...parents]));
  }, [selectedFile?.path]);

  useEffect(() => {
    const match = location.hash.match(/^#L(\d+)(?:-L?(\d+))?$/);
    setSelectedLines(match ? `${match[1]}${match[2] ? `-${match[2]}` : ""}` : "");
  }, [location.hash]);

  useEffect(() => {
    if (!cloneOpen) return undefined;
    const closeOnOutsideClick = (event) => {
      if (!event.target.closest(".repo-code-menu")) setCloneOpen(false);
    };
    document.addEventListener("mousedown", closeOnOutsideClick);
    return () => document.removeEventListener("mousedown", closeOnOutsideClick);
  }, [cloneOpen]);

  const setLineAnchor = (line, shiftKey) => {
    let range = String(line);
    if (shiftKey && firstLineRef.current) {
      range = `${Math.min(firstLineRef.current, line)}-${Math.max(firstLineRef.current, line)}`;
    } else {
      firstLineRef.current = line;
    }
    setSelectedLines(range);
    navigate(
      {
        pathname: location.pathname,
        search: location.search,
        hash: `L${range.replace("-", "-L")}`,
      },
      { replace: true },
    );
  };

  const onTreeKeyDown = (event) => {
    const items = [...(treeRef.current?.querySelectorAll("[data-tree-index]") || [])];
    const currentIndex = items.indexOf(document.activeElement);
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      const next = Math.max(
        0,
        Math.min(items.length - 1, currentIndex + (event.key === "ArrowDown" ? 1 : -1)),
      );
      items[next]?.focus();
    } else if (event.key === "Enter" && currentIndex >= 0) {
      event.preventDefault();
      items[currentIndex].click();
    } else if (event.key === "ArrowRight" && currentIndex >= 0) {
      const item = items[currentIndex];
      if (item.getAttribute("aria-expanded") === "false") {
        event.preventDefault();
        item.click();
      }
    } else if (event.key === "ArrowLeft" && currentIndex >= 0) {
      const item = items[currentIndex];
      if (item.getAttribute("aria-expanded") === "true") {
        event.preventDefault();
        item.click();
      }
    }
  };

  const copyText = async (value, success, failure) => {
    try {
      await copyToClipboard(value);
      setFileActionError("");
      success();
    } catch {
      setFileActionError(failure);
    }
  };

  const downloadFile = () => {
    const url = URL.createObjectURL(new Blob([content], { type: "text/plain" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = selectedFile?.path.split("/").pop() || "file";
    link.click();
    URL.revokeObjectURL(url);
  };

  const openRaw = () => {
    const url = URL.createObjectURL(new Blob([content], { type: "text/plain" }));
    window.open(url, "_blank", "noopener,noreferrer");
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const lastTouchCommit = selectedFile
    ? getLastTouchCommit(commits, selectedFile.path)
    : null;
  const currentFileName = selectedFile?.path.split("/").pop() || "";
  const extension = currentFileName.split(".").pop().toLowerCase();
  const highlightLanguage = LANGUAGE_BY_EXTENSION[extension];
  const lineList = content.split("\n");
  const selectedRange = selectedLines.split("-").map(Number);
  const tree = buildFileTree(availableFiles);

  const renderCommitLink = (commit) =>
    `${commitsHref}?diff=${encodeURIComponent(commit?._id || commit?.hash || "")}`;

  const snapshotSelector = (
    <label className="repo-snapshot-select-wrap">
      <span className="repo-snapshot-select-label">Commit</span>
      <select
        aria-label="Select repository snapshot"
        value={activeCommit?._id || activeCommit?.hash || ""}
        onChange={(event) => {
          const next = commits.find(
            (commit) => String(commit._id || commit.hash) === event.target.value,
          );
          changeSnapshot(next);
        }}
      >
        {commits.length === 0 && <option value="">Initial snapshot</option>}
        {[...commits].reverse().map((commit) => (
          <option key={commit._id || commit.hash} value={commit._id || commit.hash}>
            {(commit.hash || commit._id || "").slice(0, 7)} · {commit.message}
          </option>
        ))}
      </select>
    </label>
  );

  const goToFile = (
    <GoToFile
      files={availableFiles}
      inputRef={finderRef}
      onSelect={(path) => navigateToPath(path)}
    />
  );

  const activeSnapshotCommit = activeCommit || latestCommit;
  const directoryPath = pathKind === "folder" ? requestedPath : "";
  const directoryEntries = getDirectoryEntries(availableFiles, directoryPath);
  const folderParts = directoryPath ? directoryPath.split("/") : [];
  const readmeFolder = directoryPath;
  const commitCountLabel = `${commits.length} ${commits.length === 1 ? "commit" : "commits"}`;

  if (activeCommitsState?.loading) {
    return (
      <div className="repo-files-loading">
        <LoadingState message="Loading repository snapshot…" />
      </div>
    );
  }
  if (activeCommitsState?.error) {
    return (
      <div className="repo-files-error">
        <ErrorState
          message={activeCommitsState.error}
          onRetry={activeCommitsState.reload}
        />
      </div>
    );
  }
  if (repositoryState.error && !repoData && !seedRepo) {
    return (
      <div className="repo-files-error">
        <ErrorState message={repositoryState.error} onRetry={repositoryState.reload} />
      </div>
    );
  }
  if (repositoryState.loading && !repoData && !seedRepo) {
    return (
      <div className="repo-files-loading">
        <LoadingState message="Loading repository…" />
      </div>
    );
  }

  if (!isFileView) {
    return (
      <div className="repo-root-view">
        {folderParts.length > 0 && (
          <nav className="repo-folder-breadcrumbs" aria-label="Current folder">
            <button type="button" onClick={() => navigateToPath("")}>
              {repo?.name || "Repository"}
            </button>
            {folderParts.map((part, index) => {
              const path = folderParts.slice(0, index + 1).join("/");
              const active = index === folderParts.length - 1;
              return (
                <span key={path}>
                  <span aria-hidden="true">/</span>
                  <button
                    type="button"
                    aria-current={active ? "page" : undefined}
                    onClick={() => navigateToPath(path)}
                  >
                    {part}
                  </button>
                </span>
              );
            })}
          </nav>
        )}

        <div className="repo-code-toolbar">
          <div className="repo-code-toolbar-left">
            {snapshotSelector}

            {goToFile}
          </div>
          <a className="repo-snapshot-count" href={commitsHref}>
            <span style={{ display: "flex", alignItems: "center", gap: "4px" }}>
              <PixelIcon name="clock" size={14} />
              {commitCountLabel}
            </span>
          </a>
          <div className="repo-code-menu">
            <button
              type="button"
              className="repo-code-primary"
              aria-expanded={cloneOpen}
              onClick={() => setCloneOpen((open) => !open)}
            >
              Clone
            </button>
            {cloneOpen && (
              <div className="repo-code-dropdown">
                <strong>Clone this repository</strong>
                <span>Use the GitVerse CLI</span>
                <div>
                  <code>{cloneCmd}</code>
                  <button
                    type="button"
                    onClick={() =>
                      copyText(cloneCmd, () => {
                        setCloneCopied(true);
                        window.setTimeout(() => setCloneCopied(false), 1500);
                      }, "Couldn't copy the clone command.")
                    }
                  >
                    {cloneCopied ? "Copied" : "Copy"}
                  </button>
                </div>
                <small className="repo-file-setup-note">
                  {setupNoteBefore}
                  <code>{setupNoteCommand}</code>
                  {setupNoteAfter}
                </small>
                {fileActionError && (
                  <p className="repo-file-inline-error" role="alert">
                    {fileActionError}
                  </p>
                )}
              </div>
            )}
          </div>
        </div>

        {activeSnapshotCommit && (
          <section className="repo-latest-commit" aria-label="Latest commit">
            <div className="repo-commit-author">
              <Avatar
                author={activeSnapshotCommit.author}
                fallback={repo?.owner?.username}
              />
              <strong>
                {activeSnapshotCommit.author?.username ||
                  repo?.owner?.username ||
                  "Contributor"}
              </strong>
              <a
                className="repo-commit-message"
                href={renderCommitLink(activeSnapshotCommit)}
                title={activeSnapshotCommit.message}
              >
                {activeSnapshotCommit.message}
              </a>
            </div>
            <div className="repo-commit-meta">
              <a
                href={renderCommitLink(activeSnapshotCommit)}
                className="repo-commit-hash"
              >
                {(activeSnapshotCommit.hash || activeSnapshotCommit._id || "").slice(
                  0,
                  7,
                )}
              </a>
              <span>{relativeTime(activeSnapshotCommit.createdAt)}</span>
              <a href={commitsHref}>{commitCountLabel}</a>
            </div>
          </section>
        )}

        {availableFiles.length === 0 ? (
          <section className="repo-empty-files">
            <h2>This repository is empty</h2>
            <p>Start tracking files with the GitVerse CLI:</p>
            <ol className="repo-init-steps">
              {initSteps.map((step, index) => (
                <li key={step}>
                  <div>
                    <code>{step}</code>
                    <button
                      type="button"
                      onClick={() =>
                        copyText(
                          step,
                          () => {
                            setCopiedInitStep(index);
                            window.setTimeout(() => setCopiedInitStep(-1), 1500);
                          },
                          "Couldn't copy the command.",
                        )
                      }
                    >
                      {copiedInitStep === index ? "Copied" : "Copy"}
                    </button>
                  </div>
                </li>
              ))}
            </ol>
            <small className="repo-file-setup-note">
              {setupNoteBefore}
              <code>{setupNoteCommand}</code>
              {setupNoteAfter}
            </small>
          </section>
        ) : (
          <section className="repo-file-table-card" aria-label="Repository files">
            <div className="repo-file-table">
              {directoryPath && (
                <button
                  type="button"
                  className="repo-file-row repo-file-parent-row"
                  onClick={() => navigateToPath(folderParts.slice(0, -1).join("/"))}
                >
                  <span className="repo-file-name-cell">
                    <span aria-hidden="true">↰</span>
                    <strong>..</strong>
                  </span>
                  <span className="repo-file-message-cell">Parent directory</span>
                  <span className="repo-file-time-cell" />
                </button>
              )}
              {directoryEntries.map((entry) => {
                const lastCommit = getLastTouchCommit(
                  commits,
                  entry.path,
                  entry.type === "folder",
                );
                const message = lastCommit?.message || "—";
                return (
                  <button
                    type="button"
                    key={entry.path}
                    className="repo-file-row"
                    onClick={() => navigateToPath(entry.path)}
                  >
                    <span className="repo-file-name-cell">
                      <span className="repo-file-icon" aria-hidden="true">
                        {entry.type === "folder" ? (
                          <PixelIcon name="folder" />
                        ) : (
                          fileIcon(entry.path)
                        )}
                      </span>
                      <span>{entry.name}</span>
                    </span>
                    <span className="repo-file-message-cell" title={message}>
                      {message}
                    </span>
                    <span className="repo-file-time-cell">
                      {lastCommit ? relativeTime(lastCommit.createdAt) : "—"}
                    </span>
                  </button>
                );
              })}
              {directoryEntries.length === 0 && (
                <p className="repo-empty-folder">No files in this folder.</p>
              )}
            </div>
          </section>
        )}

        <RepoReadme
          repoId={repoId}
          name={repo?.name}
          description={repo?.description}
          commitsState={activeCommitsState}
          folderPath={readmeFolder}
          canWrite={canWrite}
        />
      </div>
    );
  }

  const fileTree = (
    <FileTree
      node={tree}
      activePath={selectedFile.path}
      openFolders={openFolders}
      setOpenFolders={setOpenFolders}
      onSelect={(path) => {
        navigateToPath(path);
        setMobileTreeOpen(false);
      }}
    />
  );

  return (
    <div className={`repo-file-layout${treeCollapsed ? " is-tree-collapsed" : ""}`}>
      {mobileTreeOpen && (
        <button
          type="button"
          className="repo-tree-backdrop"
          aria-label="Close file tree"
          onClick={() => setMobileTreeOpen(false)}
        />
      )}
      {!treeCollapsed && (
        <aside
          className={`repo-file-sidebar${mobileTreeOpen ? " is-mobile-open" : ""}`}
          aria-label="Repository files"
        >
          <div className="repo-file-sidebar-heading">
            <strong>Files</strong>
            <button
              type="button"
              aria-label="Collapse file tree"
              onClick={() => {
                setTreeCollapsed(true);
                setMobileTreeOpen(false);
              }}
            >
              ‹
            </button>
          </div>
          <div className="repo-file-sidebar-controls">
            {snapshotSelector}
            <button
              type="button"
              title={canWrite ? "Add files with gitv push" : "Add files"}
              aria-label="Add file"
              onClick={() =>
                setFileActionError("Add files with gitv push from the GitVerse CLI.")
              }
            >
              +
            </button>
            <button
              type="button"
              title="Search files"
              aria-label="Search files"
              onClick={() => {
                finderRef.current?.focus();
              }}
            >
              ⌕
            </button>
          </div>
          {goToFile}
          {fileActionError && (
            <div className="repo-file-action-error" role="status">
              {fileActionError}
              <button
                type="button"
                aria-label="Dismiss message"
                onClick={() => setFileActionError("")}
              >
                ×
              </button>
            </div>
          )}
          <div
            className="repo-file-tree-list"
            role="tree"
            ref={treeRef}
            onKeyDown={onTreeKeyDown}
          >
            {fileTree}
          </div>
        </aside>
      )}

      <main className="repo-file-main">
        <div className="repo-file-topline">
          {treeCollapsed && (
            <button
              type="button"
              className="repo-file-tree-toggle"
              aria-label="Show file tree"
              onClick={() => setTreeCollapsed(false)}
            >
              <PixelIcon name="list" /> Files
            </button>
          )}
          <button
            type="button"
            className="repo-file-mobile-toggle"
            onClick={() => setMobileTreeOpen(true)}
          >
            <PixelIcon name="list" /> Files
          </button>
          <nav className="repo-file-breadcrumbs" aria-label="File path">
            <button type="button" onClick={() => navigateToPath("")}>
              {repo?.name || "Repository"}
            </button>
            {selectedFile.path.split("/").map((part, index, parts) => {
              const path = parts.slice(0, index + 1).join("/");
              const active = index === parts.length - 1;
              return (
                <span key={path}>
                  <span aria-hidden="true">/</span>
                  <button
                    type="button"
                    aria-current={active ? "page" : undefined}
                    onClick={() => navigateToPath(active ? path : path)}
                  >
                    {part}
                  </button>
                </span>
              );
            })}
          </nav>
          <button
            type="button"
            className="repo-file-copy-path"
            title="Copy file path"
            onClick={() =>
              copyText(
                selectedFile.path,
                () => {
                  setCopiedPath(true);
                  window.setTimeout(() => setCopiedPath(false), 1600);
                },
                "Couldn't copy the file path.",
              )
            }
          >
            {copiedPath ? "Copied" : "Copy path"}
          </button>
          <details className="repo-file-more-menu">
            <summary aria-label="More file actions">···</summary>
            <div>
              <button type="button" onClick={() => navigateToPath("")}>
                Browse repository
              </button>
              <a href={`${commitsHref}?path=${encodeURIComponent(selectedFile.path)}`}>
                File history
              </a>
            </div>
          </details>
        </div>

        <section className="repo-file-commit-bar" aria-label="File commit">
          <div className="repo-commit-author">
            <Avatar author={lastTouchCommit?.author} fallback={repo?.owner?.username} />
            <strong>
              {lastTouchCommit?.author?.username ||
                repo?.owner?.username ||
                "Contributor"}
            </strong>
            <a
              className="repo-commit-message"
              href={renderCommitLink(lastTouchCommit)}
              title={lastTouchCommit?.message || "No file-specific commit found"}
            >
              {lastTouchCommit?.message || "No file-specific commit found"}
            </a>
          </div>
          <div className="repo-commit-meta">
            {lastTouchCommit && (
              <>
                <a
                  href={renderCommitLink(lastTouchCommit)}
                  className="repo-commit-hash"
                >
                  {(lastTouchCommit.hash || lastTouchCommit._id || "").slice(0, 7)}
                </a>
                <span>{relativeTime(lastTouchCommit.createdAt)}</span>
              </>
            )}
            <a
              className="repo-history-button"
              href={`${commitsHref}?path=${encodeURIComponent(selectedFile.path)}`}
            >
              History
            </a>
          </div>
        </section>

        <section className="repo-file-viewer" aria-label="File contents">
          <div className="repo-file-toolbar">
            <div className="repo-file-toolbar-left">
              <div className="repo-code-segmented" aria-label="File view">
                {/\.(md|markdown)$/i.test(currentFileName) ? (
                  <>
                    <button
                      type="button"
                      className={markdownMode === "code" ? "is-active" : ""}
                      onClick={() => setMarkdownMode("code")}
                    >
                      Code
                    </button>
                    <button
                      type="button"
                      className={markdownMode === "preview" ? "is-active" : ""}
                      onClick={() => setMarkdownMode("preview")}
                    >
                      Preview
                    </button>
                  </>
                ) : (
                  <>
                    <button type="button" className="is-active">
                      Code
                    </button>
                    <button
                      type="button"
                      disabled
                      title="Blame view is not available yet"
                    >
                      Blame
                    </button>
                  </>
                )}
              </div>
              <span>
                {contentStatus === "ready" ? `${lineList.length} lines` : "— lines"}
              </span>
              <span>
                {formatFileSize(selectedFile.size ?? FILE_SIZES[currentFileName])}
              </span>
            </div>
            <div className="repo-file-actions">
              <button
                type="button"
                onClick={openRaw}
                disabled={contentStatus !== "ready"}
              >
                Raw
              </button>
              <button
                type="button"
                onClick={() =>
                  copyText(
                    content,
                    () => {
                      setCopied(true);
                      window.setTimeout(() => setCopied(false), 1600);
                    },
                    "Couldn't copy file contents.",
                  )
                }
                disabled={contentStatus !== "ready"}
              >
                {copied ? "Copied" : "Copy"}
              </button>
              <button
                type="button"
                onClick={downloadFile}
                disabled={contentStatus !== "ready"}
              >
                Download
              </button>
              <button
                type="button"
                className={wrapLines ? "is-active" : ""}
                aria-pressed={wrapLines}
                onClick={() => setWrapLines((value) => !value)}
              >
                Wrap
              </button>
              {canWrite && (
                <button type="button" disabled title="Web editing is not available yet">
                  Edit
                </button>
              )}
            </div>
          </div>
          {fileActionError && (
            <div className="repo-file-inline-error" role="status">
              {fileActionError}
            </div>
          )}
          <div className={`repo-code-scroll${wrapLines ? " wrap-lines" : ""}`}>
            {contentStatus === "loading" && <LoadingState message="Loading file…" />}
            {contentStatus === "error" && (
              <div className="repo-file-message">{contentError}</div>
            )}
            {contentStatus === "ready" &&
            markdownMode === "preview" &&
            /\.(md|markdown)$/i.test(currentFileName) ? (
              <MarkdownFilePreview content={content} />
            ) : (
              contentStatus === "ready" && (
                <table className="repo-code-table">
                  <tbody>
                    {lineList.map((line, index) => {
                      const lineNumber = index + 1;
                      const selected =
                        selectedRange.length &&
                        lineNumber >= selectedRange[0] &&
                        lineNumber <= (selectedRange[1] || selectedRange[0]);
                      const highlighted =
                        line && highlightLanguage
                          ? hljs.highlight(line, {
                              language: highlightLanguage,
                              ignoreIllegals: true,
                            }).value
                          : null;
                      return (
                        <tr
                          key={lineNumber}
                          id={`L${lineNumber}`}
                          className={selected ? "is-line-selected" : ""}
                        >
                          <td className="repo-line-number">
                            <a
                              href={`#L${lineNumber}`}
                              onClick={(event) => {
                                event.preventDefault();
                                setLineAnchor(lineNumber, event.shiftKey);
                              }}
                            >
                              {lineNumber}
                            </a>
                          </td>
                          <td>
                            {highlighted != null ? (
                              <code
                                className={`hljs language-${highlightLanguage}`}
                                dangerouslySetInnerHTML={{ __html: highlighted || " " }}
                              />
                            ) : (
                              <code>{line || " "}</code>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              )
            )}
            {contentStatus === "idle" && (
              <p className="repo-file-message">Choose a file to view its contents.</p>
            )}
          </div>
        </section>
      </main>
    </div>
  );
}
