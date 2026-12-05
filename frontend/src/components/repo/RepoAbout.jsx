import { useEffect, useRef, useState } from "react";
import PixelIcon from "../shared/PixelIcons";

function InitialsAvatar({ person, size = 28 }) {
  const username = person?.username || person?.name || "?";
  return person?.avatar ? (
    <img
      className="repo-about-avatar"
      src={person.avatar}
      alt=""
      width={size}
      height={size}
    />
  ) : (
    <span
      className="repo-about-avatar repo-about-avatar-fallback"
      style={{ width: size, height: size }}
      aria-hidden="true"
    >
      {username[0].toUpperCase()}
    </span>
  );
}

export default function RepoAbout({
  repo,
  commitsHref,
  languages = [],
  commits = [],
  isOwner,
  isCollaborator,
  isPublic,
  onEditDescription,
  onDelete,
  onRequestCollaboration,
  requestPending = false,
  savingDescription,
  deleting,
  requestingCollaboration,
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef(null);
  const people = repo?.collaborators?.length
    ? repo.collaborators
    : repo?.owner
      ? [{ ...repo.owner, role: "owner" }]
      : [];
  const stars = repo?.starCount ?? repo?.stars;
  const snapshots = commits.length;

  useEffect(() => {
    if (!menuOpen) return undefined;
    const closeOnEscape = (event) => {
      if (event.key === "Escape") setMenuOpen(false);
    };
    const closeOutside = (event) => {
      if (!menuRef.current?.contains(event.target)) setMenuOpen(false);
    };
    document.addEventListener("keydown", closeOnEscape);
    document.addEventListener("mousedown", closeOutside);
    return () => {
      document.removeEventListener("keydown", closeOnEscape);
      document.removeEventListener("mousedown", closeOutside);
    };
  }, [menuOpen]);

  return (
    <aside className="repo-about-panel" aria-label="Repository details">
      <section className="repo-about-section">
        <div className="repo-about-title-row">
          <h2>About</h2>
          {isOwner && (
            <div className="repo-about-menu" ref={menuRef}>
              <button
                type="button"
                aria-label="Repository settings"
                aria-expanded={menuOpen}
                onClick={() => setMenuOpen((open) => !open)}
              >
                <PixelIcon name="settings" />
              </button>
              {menuOpen && (
                <div className="repo-about-menu-popover" role="menu">
                  <button
                    type="button"
                    role="menuitem"
                    disabled={savingDescription}
                    onClick={() => {
                      setMenuOpen(false);
                      onEditDescription();
                    }}
                  >
                    {savingDescription ? "Saving description…" : "Edit description"}
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    disabled={deleting}
                    onClick={() => {
                      setMenuOpen(false);
                      onDelete();
                    }}
                  >
                    {deleting ? "Deleting repository…" : "Delete repository"}
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
        <p className="repo-about-description">
          {repo?.description || "No description provided."}
        </p>
        {repo?.website && (
          <a
            className="repo-about-website"
            href={repo.website}
            target="_blank"
            rel="noreferrer"
          >
            <PixelIcon name="external" size={14} />{" "}
            {repo.website.replace(/^https?:\/\//, "")}
          </a>
        )}
        <nav className="repo-about-links" aria-label="Repository activity">
          <a href="#repo-readme">
            <PixelIcon name="file-text" /> <span>Readme</span>
          </a>
          <a href={commitsHref}>
            <PixelIcon name="clock" /> <span>Activity</span>
          </a>
          {stars != null && (
            <span>
              <PixelIcon name="star" size={14} /> <span>{stars} stars</span>
            </span>
          )}
          {repo?.watchingCount != null && (
            <span>
              <PixelIcon name="eye" size={14} />{" "}
              <span>{repo.watchingCount} watching</span>
            </span>
          )}
          {repo?.forkCount != null && (
            <span>
              <PixelIcon name="fork" size={14} /> <span>{repo.forkCount} forks</span>
            </span>
          )}
        </nav>
        {!isOwner && !isCollaborator && isPublic && (
          <button
            className="repo-about-request"
            type="button"
            onClick={onRequestCollaboration}
            disabled={requestingCollaboration || requestPending}
          >
            {requestPending
              ? "Request pending"
              : requestingCollaboration
                ? "Sending request…"
                : "Request collaboration"}
          </button>
        )}
      </section>

      <section className="repo-about-section">
        <div className="repo-about-title-row">
          <h2>Releases</h2>
          <a href={commitsHref}>{snapshots}</a>
        </div>
        <p className="repo-about-muted">No releases published.</p>
      </section>

      {people.length > 0 && (
        <section className="repo-about-section">
          <div className="repo-about-title-row">
            <h2>Contributors</h2>
            <span className="repo-about-count">{people.length}</span>
          </div>
          <div className="repo-about-people">
            {people.map((person, index) => (
              <div
                key={person._id || person.username || index}
                className="repo-about-person"
              >
                <InitialsAvatar person={person} size={28} />
                <span>
                  <strong>{person.username || person.name || "Contributor"}</strong>
                  {(person.name || person.fullName) &&
                    (person.name || person.fullName) !== person.username && (
                      <small>{person.name || person.fullName}</small>
                    )}
                </span>
              </div>
            ))}
          </div>
        </section>
      )}

      <section className="repo-about-section">
        <h2>Languages</h2>
        {languages.length > 0 ? (
          <>
            <div className="repo-language-bar" aria-label="Language breakdown">
              {languages.map((language, index) => (
                <span
                  key={language.name}
                  className={`repo-language-color-${index % 4}`}
                  style={{ width: `${language.percent}%` }}
                  title={`${language.name} ${language.percent}%`}
                />
              ))}
            </div>
            <div className="repo-language-list">
              {languages.map((language, index) => (
                <span key={language.name}>
                  <i className={`repo-language-color-${index % 4}`} />
                  {language.name}
                  <b>{language.percent}%</b>
                </span>
              ))}
            </div>
          </>
        ) : (
          <p className="repo-about-muted">No language data yet.</p>
        )}
      </section>
    </aside>
  );
}
