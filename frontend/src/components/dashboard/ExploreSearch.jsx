// ExploreSearch.jsx — search box + results for the Explore & Feed page.
// Searches repositories (name, owner/name, description, language) and users.
// Typing "@maya" searches users only. Uses the komorebi-* classes defined in Dashboard.jsx.

import { useMemo, useRef, useState } from "react";
import PixelIcon from "../shared/PixelIcons";

const ownerIdOf = (r) => String(r.owner?._id || r.owner || "");
const ownerNameOf = (r) => r.owner?.username || r.ownerName || "";

// prefix matches first, then alphabetical
const rank = (text, q) => (String(text).toLowerCase().startsWith(q) ? 0 : 1);

export default function ExploreSearch({
  query,
  setQuery,
  repos = [], // every repo the page knows about
  extraUsers = [], // optional: [{ _id, username }] from a users API
  currentUserId,
  starredIds,
  onToggleStar,
  onOpenRepo, // (repo) => void
  onOpenUser, // (user) => void
}) {
  const [scope, setScope] = useState("all"); // all | repos | users
  const inputRef = useRef(null);

  const raw = query.trim();
  const usersOnly = raw.startsWith("@");
  const q = (usersOnly ? raw.slice(1) : raw).toLowerCase();

  // Public repos + the current user's own, de-duplicated by owner/name.
  // The same repo can arrive from the API and from seed data with different
  // _ids, so we keep the real (Mongo ObjectId) record and fill any gaps
  // (language, stars, ...) from the other copy.
  const visibleRepos = useMemo(() => {
    const isMongoId = (id) => /^[0-9a-fA-F]{24}$/.test(String(id));
    const byKey = new Map();
    repos.forEach((r) => {
      if (!r?._id) return;
      if (!(r.visibility !== false || ownerIdOf(r) === String(currentUserId))) return;
      const key = `${ownerNameOf(r) || ownerIdOf(r)}/${r.name}`.toLowerCase();
      const prev = byKey.get(key);
      if (!prev) {
        byKey.set(key, r);
        return;
      }
      const preferPrev = isMongoId(prev._id) || !isMongoId(r._id);
      const keep = preferPrev ? prev : r;
      const other = preferPrev ? r : prev;
      const filled = Object.fromEntries(
        Object.entries(keep).filter(([, v]) => v != null && v !== ""),
      );
      byKey.set(key, { ...other, ...filled });
    });
    return [...byKey.values()];
  }, [repos, currentUserId]);

  // Users = repo owners + any extra users passed in
  const users = useMemo(() => {
    const map = new Map();
    visibleRepos.forEach((r) => {
      const username = ownerNameOf(r);
      if (!username) return;
      const key = ownerIdOf(r) || username;
      const entry = map.get(key) || { _id: ownerIdOf(r), username, repoCount: 0 };
      entry.repoCount += 1;
      map.set(key, entry);
    });
    extraUsers.forEach((u) => {
      if (!u?.username) return;
      const key = u._id || u.username;
      if (!map.has(key))
        map.set(key, { _id: u._id || "", username: u.username, repoCount: 0 });
    });
    return [...map.values()];
  }, [visibleRepos, extraUsers]);

  const repoMatches = useMemo(() => {
    if (!q || usersOnly || scope === "users") return [];
    return visibleRepos
      .filter((r) =>
        [`${ownerNameOf(r)}/${r.name}`, r.description, r.language].some((v) =>
          v?.toLowerCase().includes(q),
        ),
      )
      .sort((a, b) => rank(a.name, q) - rank(b.name, q) || a.name.localeCompare(b.name))
      .slice(0, 20);
  }, [visibleRepos, q, usersOnly, scope]);

  const userMatches = useMemo(() => {
    if (!q || scope === "repos") return [];
    return users
      .filter((u) => u.username.toLowerCase().includes(q))
      .sort(
        (a, b) =>
          rank(a.username, q) - rank(b.username, q) ||
          a.username.localeCompare(b.username),
      )
      .slice(0, 8);
  }, [users, q, scope]);

  const total = repoMatches.length + userMatches.length;

  const handleKeyDown = (e) => {
    if (e.key === "Escape") {
      setQuery("");
    } else if (e.key === "Enter" && total > 0) {
      e.preventDefault();
      // open the best match: users first for "@", otherwise the top repo
      if (usersOnly || (!repoMatches.length && userMatches.length))
        onOpenUser?.(userMatches[0]);
      else onOpenRepo?.(repoMatches[0]);
    }
  };

  return (
    <div className="space-y-3">
      {/* Search box + scope chips */}
      <div className="komorebi-card p-3 flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
        <div className="flex-1 flex items-center gap-2 komorebi-input px-3 py-1.5">
          <span className="text-xs" style={{ color: "var(--text-muted)" }}>
            ⌕
          </span>
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Search repositories or @usernames…"
            className="w-full bg-transparent outline-none text-xs"
            aria-label="Search repositories or usernames"
          />
          {query && (
            <button
              type="button"
              onClick={() => {
                setQuery("");
                inputRef.current?.focus();
              }}
              className="text-xs font-mono-code cursor-pointer"
              style={{ color: "var(--text-muted)" }}
              aria-label="Clear search"
            >
              <PixelIcon name="close" />
            </button>
          )}
        </div>

        <div className="flex items-center gap-1">
          {[
            { id: "all", label: "All" },
            { id: "repos", label: "Repositories" },
            { id: "users", label: "Users" },
          ].map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => setScope(s.id)}
              className={`komorebi-btn px-2.5 py-1 text-xs ${scope === s.id ? "btn-primary-soft" : ""}`}
            >
              {s.label}
            </button>
          ))}
        </div>
      </div>

      {/* Results */}
      {raw && q && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <span
              className="text-xs font-mono-code"
              style={{ color: "var(--text-muted)" }}
            >
              {total} result{total === 1 ? "" : "s"} for “{raw}”
            </span>
            <button
              type="button"
              onClick={() => setQuery("")}
              className="text-xs font-mono-code hover:underline cursor-pointer"
              style={{ color: "var(--accent-primary)" }}
            >
              ← Back to feed
            </button>
          </div>

          {total === 0 && (
            <div
              className="komorebi-card p-8 text-center text-xs"
              style={{ color: "var(--text-secondary)" }}
            >
              Nothing matched. Try a repository name,{" "}
              <span className="font-mono-code">owner/name</span>, or
              <span className="font-mono-code"> @username</span>.
            </div>
          )}

          {userMatches.length > 0 && (
            <div className="space-y-2">
              <div
                className="text-xs font-semibold uppercase tracking-wider"
                style={{ color: "var(--text-muted)" }}
              >
                Users
              </div>
              {userMatches.map((u) => (
                <div
                  key={u._id || u.username}
                  className="komorebi-card komorebi-card-hover p-3 flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div
                      className="w-8 h-8 rounded flex items-center justify-center font-pixel text-sm font-bold uppercase shrink-0"
                      style={{
                        backgroundColor: "var(--accent-secondary)",
                        color: "var(--accent-primary-fg)",
                      }}
                    >
                      {u.username[0]}
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-semibold truncate">
                        @{u.username}
                      </div>
                      {u.repoCount > 0 && (
                        <div
                          className="text-xs font-mono-code"
                          style={{ color: "var(--text-muted)" }}
                        >
                          {u.repoCount}{" "}
                          {u.repoCount === 1 ? "repository" : "repositories"}
                        </div>
                      )}
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={!u._id}
                    onClick={() => onOpenUser?.(u)}
                    className="komorebi-btn px-3 py-1 text-xs shrink-0"
                    style={!u._id ? { opacity: 0.4, cursor: "not-allowed" } : undefined}
                  >
                    View profile
                  </button>
                </div>
              ))}
            </div>
          )}

          {repoMatches.length > 0 && (
            <div className="space-y-2">
              <div
                className="text-xs font-semibold uppercase tracking-wider"
                style={{ color: "var(--text-muted)" }}
              >
                Repositories
              </div>
              {repoMatches.map((r) => {
                const starred = starredIds?.has(r._id);
                const owner = ownerNameOf(r);
                return (
                  <div
                    key={r._id}
                    className="komorebi-card komorebi-card-hover p-3 flex flex-col md:flex-row md:items-center justify-between gap-3"
                  >
                    <div className="min-w-0 space-y-1">
                      <button
                        type="button"
                        onClick={() => onOpenRepo?.(r)}
                        className="font-mono-code text-xs font-semibold hover:underline text-left cursor-pointer truncate max-w-full"
                        style={{ color: "var(--accent-primary)" }}
                      >
                        {owner ? `${owner}/` : ""}
                        {r.name}
                      </button>
                      {r.description && (
                        <p
                          className="text-xs line-clamp-2"
                          style={{ color: "var(--text-secondary)" }}
                        >
                          {r.description}
                        </p>
                      )}
                      <div
                        className="flex items-center gap-2 text-xs font-mono-code"
                        style={{ color: "var(--text-muted)" }}
                      >
                        {r.language && <span>● {r.language}</span>}
                        {(r.stars ?? r.starsCount) != null && (
                          <span className="inline-flex items-center gap-1"><PixelIcon name="star" size={12} /> {r.stars ?? r.starsCount}</span>
                        )}
                        {r.visibility === false && <span>Private</span>}
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => onToggleStar?.(r)}
                        className="komorebi-btn px-2.5 py-1 text-xs font-mono-code"
                      >
                        <PixelIcon name="star" size={14} fill={starred ? "currentColor" : "none"} />
                        {starred ? "Starred" : "Star"}
                      </button>
                      <button
                        type="button"
                        onClick={() => onOpenRepo?.(r)}
                        className="komorebi-btn px-3 py-1 text-xs"
                      >
                        Open
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
