// frontend/src/components/dashboard/ActivityFeed.jsx
import { useEffect, useState } from "react";
import { getUserActivity } from "../../api/users";
import "./dashboard.css";

const ACTIVITY_LABELS = {
    commit_pushed: "pushed a commit",
    issue_opened: "opened an issue",
    repo_created: "created a repository",
    meeting_joined: "joined a meeting",
};

const getActivityDescription = (item) => {
    if (item.type === "commit_pushed") {
        return item.meta?.message || "Committed changes";
    }
    if (item.type === "issue_opened") {
        return item.meta?.title || "Opened an issue";
    }
    if (item.type === "repo_created") {
        return item.meta?.visibility ? "Created a public repository" : "Created a private repository";
    }
    if (item.type === "meeting_joined") {
        return item.meta?.title || "Joined a meeting";
    }
    return "Updated GitVerse";
};

const formatDate = (value) => {
    const date = new Date(value);
    return Number.isNaN(date.getTime())
        ? "Date unavailable"
        : date.toLocaleString();
};

export default function ActivityFeed() {
    const [items, setItems] = useState([]);
    const [cursor, setCursor] = useState(null);
    const [loading, setLoading] = useState(true);
    const [hasMore, setHasMore] = useState(false);
    const [error, setError] = useState("");

    const fetch = async (c = null) => {
        setLoading(true);
        setError("");
        try {
            const resp = await getUserActivity({ limit: 20, cursor: c });
            const { results, nextCursor } = resp.data;
            setItems((p) => [...p, ...results]);
            setCursor(nextCursor);
            setHasMore(!!nextCursor);
        } catch (e) {
            console.error("Failed to load activity", e);
            setError("Couldn't load your activity.");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetch();
    }, []);

    return (
        <div className="activity-feed">
            <h2>Your Activity</h2>
            {error ? (
                <p className="empty-state">
                    {error}{" "}
                    <button type="button" onClick={() => fetch()}>
                        Retry
                    </button>
                </p>
            ) : items.length === 0 && !loading ? (
                <p className="empty-state">No activity yet.</p>
            ) : (
                <div className="activity-list">
                    {items.map((it) => (
                        <article key={`${it.type}-${it._id}`} className="activity-card">
                            <span className={`activity-icon activity-${it.type}`} aria-hidden="true">
                                <PixelIcon name={it.type === "commit_pushed" ? "commit" : it.type === "issue_opened" ? "issue" : it.type === "repo_created" ? "repository" : "explore"} />
                            </span>
                            <div className="activity-content">
                                <p className="activity-summary">
                                    <strong>{ACTIVITY_LABELS[it.type] || "updated GitVerse"}</strong>
                                    {it.repoName && it.repoName !== "unknown" && (
                                        <> in <span className="activity-repo">{it.repoName}</span></>
                                    )}
                                </p>
                                <p className="activity-description">{getActivityDescription(it)}</p>
                                <time className="activity-time" dateTime={it.createdAt}>
                                    {formatDate(it.createdAt)}
                                </time>
                            </div>
                        </article>
                    ))}
                </div>
            )}
            {loading && <p>Loading…</p>}
            {hasMore && !loading && (
                <button className="load-more" onClick={() => fetch(cursor)}>
                    Load More
                </button>
            )}
        </div>
    );
}
import PixelIcon from "../shared/PixelIcons";