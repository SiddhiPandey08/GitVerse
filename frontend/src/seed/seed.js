/**
 * ============================================================================
 * GITVERSE FRONTEND SEED DATA (frontend/src/seed/seed.js)
 * Aligned 1:1 with backend/seed/seed.js and Komorebi Design Tokens.
 * Named exports for use across Dashboard, RepoDetails, Commits, Diff, Issues, etc.
 * ============================================================================
 */

export const ATMOSPHERES = [
  {
    id: "sakura",
    label: "Sakura",
    dot: "#d9778a",
    dayMood: "Sakura Day",
    nightMood: "Midnight Sakura",
  },
  {
    id: "matcha",
    label: "Matcha",
    dot: "#4a7c59",
    dayMood: "Matcha Breeze",
    nightMood: "Night Forest",
  },
  {
    id: "rainy",
    label: "Rainy",
    dot: "#547294",
    dayMood: "Tokyo Rain",
    nightMood: "Midnight Rain",
  },
  {
    id: "sunset",
    label: "Sunset",
    dot: "#c86d51",
    dayMood: "Sunset Train",
    nightMood: "Starlit Dusk",
  },
];

export const WINDOW_PALETTES = {
  light: {
    sakura: {
      sky1: "#6e5a8a", sky2: "#b388a6", sky3: "#f2c1cc", sun: "#fff3e6",
      hill: "#5c4e75", ground: "#3e3352", train: "#fffaf5", lantern: "#ffd166",
      particle: "#ff9ebb", rain: false,
    },
    matcha: {
      sky1: "#699e89", sky2: "#a8d4be", sky3: "#edf0da", sun: "#fffce3",
      hill: "#558061", ground: "#385741", train: "#fcfdf9", lantern: "#ffd166",
      particle: "#7bc490", rain: false,
    },
    rainy: {
      sky1: "#4d6580", sky2: "#7893b0", sky3: "#afc3d9", sun: "#e3edf7",
      hill: "#415770", ground: "#2d3e52", train: "#f2f6fa", lantern: "#ffca57",
      particle: "#cce3f5", rain: true,
    },
    sunset: {
      sky1: "#754c61", sky2: "#c97577", sky3: "#f5b982", sun: "#fff4c2",
      hill: "#6e4557", ground: "#4a2d3a", train: "#fff8f2", lantern: "#ffe07d",
      particle: "#ffbe76", rain: false,
    },
  },
  dark: {
    sakura: {
      sky1: "#0e0d1a", sky2: "#1c1a33", sky3: "#36294a", sun: "#f7ead9",
      hill: "#171529", ground: "#0d0c17", train: "#2d2a45", lantern: "#ffd166",
      particle: "#f29cb0", rain: false,
    },
    matcha: {
      sky1: "#0b120e", sky2: "#16241c", sky3: "#263d30", sun: "#eef5dc",
      hill: "#121f17", ground: "#0a120d", train: "#22362a", lantern: "#e5a952",
      particle: "#9ee6b3", rain: false,
    },
    rainy: {
      sky1: "#0a0f17", sky2: "#141e2e", sky3: "#23334d", sun: "#d4e2f2",
      hill: "#101826", ground: "#080d14", train: "#1e2c42", lantern: "#ffca57",
      particle: "#7ea6d6", rain: true,
    },
    sunset: {
      sky1: "#120c17", sky2: "#291a30", sky3: "#4f2b3d", sun: "#fae6c3",
      hill: "#1f1426", ground: "#110a14", train: "#36233d", lantern: "#eba357",
      particle: "#eb8a6c", rain: false,
    },
  },
};

export const WINDOW_STARS = [
  { x: 18, y: 12 },
  { x: 46, y: 22 },
  { x: 78, y: 10 },
  { x: 112, y: 19 },
  { x: 145, y: 11 },
  { x: 215, y: 14 },
  { x: 226, y: 28 },
  { x: 64, y: 31 },
];

export const CURRENT_USER = {
  _id: "user-demo",
  username: "demo",
  email: "demo@seed.gitverse.dev",
  starredRepositories: ["repo-campus-connect", "repo-quantum-sandbox", "repo-tcet-acm", "repo-notemind"],
};

export const SEEDED_USER_REPOS = [
  {
    _id: "repo-notemind",
    name: "notemind",
    description: "Notes app with a second brain — markdown canvas, bi-directional tags, and instant MinIO snapshot sync.",
    visibility: true,
    owner: { _id: "user-demo", username: "demo" },
    collaborators: [{ _id: "user-arjun", username: "arjun_dev" }],
    language: "React",
    languageColor: "#61dafb",
    stars: 34,
    latestCommit: {
      _id: "9a4f12e",
      message: "Add tag filtering",
      author: { _id: "user-demo", username: "demo" },
      createdAt: new Date(Date.now() - 18 * 864e5).toISOString(),
    },
    files: ["README.md", "editor.jsx", "tags.js"],
    openIssuesCount: 2,
    updatedAt: new Date(Date.now() - 18 * 864e5).toISOString(),
  },
  {
    _id: "repo-sojourn",
    name: "sojourn",
    description: "Airbnb-style listings platform with real-time bookings & reviews.",
    visibility: true,
    owner: { _id: "user-demo", username: "demo" },
    collaborators: [],
    language: "JavaScript",
    languageColor: "#f1e05a",
    stars: 12,
    latestCommit: {
      _id: "c-sojourn-5",
      message: "Update README with setup steps",
      author: { _id: "user-demo", username: "demo" },
      createdAt: new Date(Date.now() - 9 * 864e5).toISOString(),
    },
    files: ["README.md", ".gitignore", "server.js", "listings.js", "review.js"],
    openIssuesCount: 1,
    updatedAt: new Date(Date.now() - 9 * 864e5).toISOString(),
  },
  {
    _id: "repo-meridian",
    name: "meridian",
    description: "Video conferencing with WebRTC, mesh audio-video routing and chat channels.",
    visibility: false,
    owner: { _id: "user-demo", username: "demo" },
    collaborators: [{ _id: "user-maya", username: "maya.codes" }],
    language: "JavaScript",
    languageColor: "#f1e05a",
    stars: 19,
    latestCommit: {
      _id: "c-meridian-4",
      message: "Fix mute button state",
      author: { _id: "user-demo", username: "demo" },
      createdAt: new Date(Date.now() - 6 * 864e5).toISOString(),
    },
    files: ["README.md", "server.js", "peer.js"],
    openIssuesCount: 1,
    updatedAt: new Date(Date.now() - 6 * 864e5).toISOString(),
  },
  {
    _id: "repo-proconnect",
    name: "proconnect",
    description: "LinkedIn-style professional networking app for developer resumes.",
    visibility: true,
    owner: { _id: "user-demo", username: "demo" },
    collaborators: [],
    language: "Node.js",
    languageColor: "#68a063",
    stars: 8,
    latestCommit: {
      _id: "c-proconnect-3",
      message: "Add connection requests",
      author: { _id: "user-demo", username: "demo" },
      createdAt: new Date(Date.now() - 3 * 864e5).toISOString(),
    },
    files: ["README.md", "feed.js", "connections.js"],
    openIssuesCount: 1,
    updatedAt: new Date(Date.now() - 3 * 864e5).toISOString(),
  },
  {
    _id: "repo-dsa-java",
    name: "dsa-java",
    description: "Data structures and algorithms in Java with visual test runners.",
    visibility: true,
    owner: { _id: "user-demo", username: "demo" },
    collaborators: [],
    language: "Java",
    languageColor: "#b07219",
    stars: 15,
    latestCommit: {
      _id: "c-dsa-4",
      message: "Add Dijkstra",
      author: { _id: "user-demo", username: "demo" },
      createdAt: new Date(Date.now() - 1 * 864e5).toISOString(),
    },
    files: ["README.md", "BinarySearch.java", "LinkedList.java", "Graph.java", "Dijkstra.java"],
    openIssuesCount: 1,
    updatedAt: new Date(Date.now() - 1 * 864e5).toISOString(),
  },
  {
    _id: "repo-gitverse-cli",
    name: "gitverse-cli",
    description: "The .gitV command line version control client and MinIO snapshot syncer.",
    visibility: true,
    owner: { _id: "user-demo", username: "demo" },
    collaborators: [],
    language: "JavaScript",
    languageColor: "#f1e05a",
    stars: 48,
    latestCommit: {
      _id: "c-cli-3",
      message: "Add push and pull",
      author: { _id: "user-demo", username: "demo" },
      createdAt: new Date(Date.now() - 2 * 864e5).toISOString(),
    },
    files: ["README.md", "login.js", "push.js", "pull.js"],
    openIssuesCount: 1,
    updatedAt: new Date(Date.now() - 2 * 864e5).toISOString(),
  },
];

export const SEEDED_COMMUNITY_REPOS = [
  {
    _id: "repo-campus-connect",
    name: "campus-connect",
    description: "Event and club discovery for campuses",
    visibility: true,
    owner: { _id: "user-arjun", username: "arjun_dev" },
    language: "JavaScript",
    stars: 42,
    latestCommit: { message: "Add RSVP flow" },
  },
  {
    _id: "repo-weather-cli",
    name: "weather-cli",
    description: "Weather in your terminal",
    visibility: true,
    owner: { _id: "user-arjun", username: "arjun_dev" },
    language: "Python",
    stars: 29,
    latestCommit: { message: "Add 5 day forecast" },
  },
  {
    _id: "repo-quantum-sandbox",
    name: "quantum-sandbox",
    description: "Playing with qubits and circuits",
    visibility: true,
    owner: { _id: "user-maya", username: "maya.codes" },
    language: "Python",
    stars: 67,
    latestCommit: { message: "Add Grover search" },
  },
  {
    _id: "repo-tcet-acm",
    name: "tcet-acm-sigai-site",
    description: "Website for the ACM SIGAI chapter",
    visibility: true,
    owner: { _id: "user-kabir", username: "kabir_k" },
    language: "JavaScript",
    stars: 53,
    latestCommit: { message: "Add team page" },
  },
];

export const SEEDED_EXPLORE_FEED = [
  {
    id: "feed-1",
    type: "release",
    author: "maya.codes",
    repoName: "quantum-sandbox",
    repoId: "repo-quantum-sandbox",
    actionText: "released",
    timeAgo: "4 hours ago",
    version: "v1.4.0 — Grover Search & QFT Visualizer",
    title: "1.4.0 (2026-11-16)",
    callout: "Simulation Engine Upgrade",
    summary:
      "Added state-vector amplitude histograms and zero-dependency Grover oracle circuits. Pushed full snapshot bundle via .gitV CLI.",
    tags: ["Python", "Quantum", "Release"],
    contributors: ["M", "A", "D"],
    reactions: 14,
    reacted: false,
  },
  {
    id: "feed-2",
    type: "blog",
    author: "arjun_dev",
    repoName: "campus-connect",
    repoId: "repo-campus-connect",
    actionText: "published a devlog",
    timeAgo: "1 day ago",
    version: "Engineering Blog",
    title: "Scaling Campus RSVP Streams with MongoDB Change Streams & MinIO",
    callout: null,
    summary:
      "How we replaced polling with lightweight cursor streams and snapshot object keys (repoId/commitId/file) to cut dashboard latency below 20ms.",
    tags: ["MERN", "Architecture", "MinIO"],
    contributors: ["A", "K"],
    reactions: 28,
    reacted: true,
  },
  {
    id: "feed-3",
    type: "release",
    author: "kabir_k",
    repoName: "tcet-acm-sigai-site",
    repoId: "repo-tcet-acm",
    actionText: "released",
    timeAgo: "3 days ago",
    version: "v2.1.0 — SIGAI Event & Team Portal",
    title: "2.1.0 (2026-11-13)",
    callout: null,
    summary:
      "Shipped responsive workshop schedule cards, speaker archives, and automated member badge sync for the ACM SIGAI chapter.",
    tags: ["JavaScript", "Community", "UI"],
    contributors: ["K", "M", "A", "D"],
    reactions: 19,
    reacted: false,
  },
];

export const SEEDED_CHANGELOG_UPDATES = [
  {
    time: "2 days ago",
    title: "Komorebi 4-Atmosphere Day/Night Studio themes now persist per user",
  },
  {
    time: "4 days ago",
    title: ".gitV push now deduplicates unchanged MinIO object snapshots",
  },
  {
    time: "1 week ago",
    title: "WebRTC #meetings room cards now record participant join/leave logs",
  },
];

export const SEEDED_ISSUES_AND_COLLAB = [
  {
    _id: "iss-1",
    repository: "repo-sojourn",
    repositoryName: "sojourn",
    title: "Add pagination to the listings page",
    description: "Infinite scroll drops frames when listings count exceeds 200.",
    status: "open",
    requestCollaboration: false,
    author: { _id: "user-demo", username: "demo" },
    daysAgo: 20,
    createdAt: new Date(Date.now() - 20 * 864e5).toISOString(),
  },
  {
    _id: "iss-2",
    repository: "repo-notemind",
    repositoryName: "notemind",
    title: "Tags should be editable inline",
    description: "Allow double clicking a tag pill in editor.jsx to rename it across all referenced notes.",
    status: "open",
    requestCollaboration: false,
    author: { _id: "user-demo", username: "demo" },
    daysAgo: 12,
    createdAt: new Date(Date.now() - 12 * 864e5).toISOString(),
  },
  {
    _id: "iss-3",
    repository: "repo-notemind",
    repositoryName: "notemind",
    title: "Request collaboration: pending",
    description: "Would love to help wire up bi-directional tag backlinks with MinIO snapshot sync.",
    status: "pending",
    requestCollaboration: true,
    author: { _id: "user-maya", username: "maya.codes" },
    daysAgo: 1,
    createdAt: new Date(Date.now() - 1 * 864e5).toISOString(),
  },
  {
    _id: "iss-4",
    repository: "repo-meridian",
    repositoryName: "meridian",
    title: "Echo when two people share audio in mesh room",
    description: "Check RTCPeerConnection audio constraint echoCancellation: true.",
    status: "open",
    requestCollaboration: false,
    author: { _id: "user-demo", username: "demo" },
    daysAgo: 9,
    createdAt: new Date(Date.now() - 9 * 864e5).toISOString(),
  },
  {
    _id: "iss-5",
    repository: "repo-proconnect",
    repositoryName: "proconnect",
    title: "Connection request badge never clears",
    description: "After accepting or declining, notification badge persists until manual reload.",
    status: "open",
    requestCollaboration: false,
    author: { _id: "user-demo", username: "demo" },
    daysAgo: 5,
    createdAt: new Date(Date.now() - 5 * 864e5).toISOString(),
  },
  {
    _id: "iss-6",
    repository: "repo-gitverse-cli",
    repositoryName: "gitverse-cli",
    title: "push re-uploads unchanged commits",
    description: "Compare remote commit tree hash before transferring chunk blobs.",
    status: "open",
    requestCollaboration: false,
    author: { _id: "user-demo", username: "demo" },
    daysAgo: 3,
    createdAt: new Date(Date.now() - 3 * 864e5).toISOString(),
  },
];

export const SEEDED_CHANNELS = [
  { _id: "seed-ch-1", name: "general", unread: 0 },
  { _id: "seed-ch-2", name: "collab-requests", unread: 1 },
  { _id: "seed-ch-3", name: "meetings", unread: 1 },
];

/**
 * Commits per repository with exact hashes, messages, author, timestamp, and files.
 */
export const SEEDED_COMMITS = {
  "repo-notemind": [
    {
      _id: "9a4f12e",
      hash: "9a4f12e",
      message: "Add tag filtering",
      isHead: true,
      author: { _id: "user-demo", username: "demo" },
      createdAt: new Date(Date.now() - 18 * 864e5).toISOString(),
      daysAgo: 18,
      files: ["tags.js", "editor.jsx", "README.md"],
      fileStats: { added: 48, removed: 19 },
      diff: {
        file: "tags.js",
        stats: { added: 24, removed: 6 },
        lines: [
          { type: "normal", oldNum: 1, newNum: 1, text: 'export const tags = ["idea", "todo", "research"];' },
          { type: "normal", oldNum: 2, newNum: 2, text: "" },
          { type: "del", oldNum: 3, newNum: null, text: '-function filterByTag(tag) { return notes; }' },
          { type: "add", oldNum: null, newNum: 3, text: '+export function filterNotesByTag(notes, tagId) {' },
          { type: "add", oldNum: null, newNum: 4, text: '+  if (!tagId) return notes;' },
          { type: "add", oldNum: null, newNum: 5, text: '+  return notes.filter((n) => n.tags?.includes(tagId));' },
          { type: "add", oldNum: null, newNum: 6, text: '+}' },
        ],
      },
    },
    {
      _id: "4d1c88b",
      hash: "4d1c88b",
      message: "Add note editor",
      isHead: false,
      author: { _id: "user-demo", username: "demo" },
      createdAt: new Date(Date.now() - 44 * 864e5).toISOString(),
      daysAgo: 44,
      files: ["editor.jsx", "README.md"],
      fileStats: { added: 32, removed: 0 },
      diff: {
        file: "editor.jsx",
        stats: { added: 32, removed: 0 },
        lines: [
          { type: "add", oldNum: null, newNum: 1, text: '+import React, { useState } from "react";' },
          { type: "add", oldNum: null, newNum: 2, text: '+' },
          { type: "add", oldNum: null, newNum: 3, text: '+export default function NoteEditor() {' },
          { type: "add", oldNum: null, newNum: 4, text: '+  return <textarea placeholder="Note canvas..." />;' },
          { type: "add", oldNum: null, newNum: 5, text: '+}' },
        ],
      },
    },
    {
      _id: "1f0e39a",
      hash: "1f0e39a",
      message: "Initial commit",
      isHead: false,
      author: { _id: "user-demo", username: "demo" },
      createdAt: new Date(Date.now() - 70 * 864e5).toISOString(),
      daysAgo: 70,
      files: ["README.md"],
      fileStats: { added: 14, removed: 0 },
      diff: {
        file: "README.md",
        stats: { added: 14, removed: 0 },
        lines: [
          { type: "add", oldNum: null, newNum: 1, text: "+# NoteMind" },
          { type: "add", oldNum: null, newNum: 2, text: "+" },
          { type: "add", oldNum: null, newNum: 3, text: "+Notes and second-brain app built with React and MinIO snapshots." },
        ],
      },
    },
  ],
  "repo-dsa-java": [
    {
      _id: "c-dsa-4",
      hash: "c-dsa-4",
      message: "Add Dijkstra shortest paths",
      isHead: true,
      author: { _id: "user-demo", username: "demo" },
      createdAt: new Date(Date.now() - 864e5).toISOString(),
      files: ["README.md", "BinarySearch.java", "LinkedList.java", "Graph.java", "Dijkstra.java"],
      snapshotFiles: [
        { path: "README.md", size: 419 },
        { path: "BinarySearch.java", size: 340 },
        { path: "LinkedList.java", size: 249 },
        { path: "Graph.java", size: 325 },
        { path: "Dijkstra.java", size: 214 },
      ],
      changedFiles: [{ path: "Dijkstra.java", status: "added" }],
      fileCount: 1,
      additions: 10,
      deletions: 0,
    },
    {
      _id: "c-dsa-3",
      hash: "c-dsa-3",
      message: "Add graph traversal algorithms",
      isHead: false,
      author: { _id: "user-demo", username: "demo" },
      createdAt: new Date(Date.now() - 12 * 864e5).toISOString(),
      files: ["README.md", "BinarySearch.java", "LinkedList.java", "Graph.java"],
      snapshotFiles: [
        { path: "README.md", size: 419 },
        { path: "BinarySearch.java", size: 340 },
        { path: "LinkedList.java", size: 249 },
        { path: "Graph.java", size: 325 },
      ],
      changedFiles: [{ path: "Graph.java", status: "added" }],
      fileCount: 1,
      additions: 9,
      deletions: 0,
    },
    {
      _id: "c-dsa-2",
      hash: "c-dsa-2",
      message: "Add linked list implementation",
      isHead: false,
      author: { _id: "user-demo", username: "demo" },
      createdAt: new Date(Date.now() - 25 * 864e5).toISOString(),
      files: ["README.md", "BinarySearch.java", "LinkedList.java"],
      snapshotFiles: [
        { path: "README.md", size: 419 },
        { path: "BinarySearch.java", size: 340 },
        { path: "LinkedList.java", size: 249 },
      ],
      changedFiles: [{ path: "LinkedList.java", status: "added" }],
      fileCount: 1,
      additions: 11,
      deletions: 0,
    },
    {
      _id: "c-dsa-1",
      hash: "c-dsa-1",
      message: "Add binary search",
      isHead: false,
      author: { _id: "user-demo", username: "demo" },
      createdAt: new Date(Date.now() - 40 * 864e5).toISOString(),
      files: ["README.md", "BinarySearch.java"],
      snapshotFiles: [
        { path: "README.md", size: 419 },
        { path: "BinarySearch.java", size: 340 },
      ],
      changedFiles: [
        { path: "README.md", status: "added" },
        { path: "BinarySearch.java", status: "added" },
      ],
      fileCount: 2,
      additions: 20,
      deletions: 0,
    },
  ],
  "repo-sojourn": [
    {
      _id: "c-sojourn-5",
      hash: "9b3e10a",
      message: "Update README with setup steps",
      isHead: true,
      author: { _id: "user-demo", username: "demo" },
      createdAt: new Date(Date.now() - 9 * 864e5).toISOString(),
      daysAgo: 9,
      files: ["README.md", "review.js", "listings.js", "server.js", ".gitignore"],
      fileStats: { added: 18, removed: 4 },
      diff: {
        file: "server/config/db.js",
        stats: { added: 48, removed: 19 },
        lines: [
          { type: "normal", oldNum: 1, newNum: 1, text: "const mongoose = require('mongoose');" },
          { type: "normal", oldNum: 2, newNum: 2, text: "" },
          { type: "normal", oldNum: 3, newNum: 3, text: "const connectDatabase = async () => {" },
          { type: "normal", oldNum: 4, newNum: 4, text: "  try {" },
          { type: "del", oldNum: 5, newNum: null, text: "-    const conn = await mongoose.connect(process.env.MONGO_URI);" },
          { type: "add", oldNum: null, newNum: 5, text: "+    const conn = await mongoose.connect(process.env.MONGO_URI, {" },
          { type: "add", oldNum: null, newNum: 6, text: "+      maxPoolSize: 20," },
          { type: "add", oldNum: null, newNum: 7, text: "+      minPoolSize: 5," },
          { type: "add", oldNum: null, newNum: 8, text: "+    });" },
          { type: "normal", oldNum: 6, newNum: 9, text: "    console.log(`MongoDB Connected: ${conn.connection.host}`);" },
          { type: "normal", oldNum: 7, newNum: 10, text: "  } catch (error) {" },
          { type: "del", oldNum: 8, newNum: null, text: "-    console.log(error);" },
          { type: "add", oldNum: null, newNum: 11, text: "+    console.error(`Database Connection Error: ${error.message}`);" },
          { type: "normal", oldNum: 9, newNum: 12, text: "    process.exit(1);" },
          { type: "normal", oldNum: 10, newNum: 13, text: "  }" },
          { type: "normal", oldNum: 11, newNum: 14, text: "};" },
        ],
      },
    },
    {
      _id: "c-sojourn-4",
      hash: "8a1d29f",
      message: "Add review model",
      isHead: false,
      author: { _id: "user-demo", username: "demo" },
      createdAt: new Date(Date.now() - 33 * 864e5).toISOString(),
      daysAgo: 33,
      files: ["review.js"],
      fileStats: { added: 22, removed: 0 },
      diff: {
        file: "review.js",
        stats: { added: 22, removed: 0 },
        lines: [
          { type: "add", oldNum: null, newNum: 1, text: '+export const review = { rating: 5, author: "demo" };' },
        ],
      },
    },
  ],
};

/**
 * File contents for code viewer (matching Image 1)
 */
export const SEEDED_FILE_CONTENTS = {
  "README.md": `# NoteMind

Notes and second-brain app built with React and MinIO snapshots.

## Features
- [x] Markdown Note Canvas
- [x] Bi-directional tags
- [ ] Instant Search

## Quick Start
\`\`\`bash
npm install
npm run dev
\`\`\`
`,
  "editor.jsx": `import React, { useState } from "react";

export default function NoteEditor({ initialContent = "", onSave }) {
  const [content, setContent] = useState(initialContent);

  return (
    <div className="note-editor">
      <div className="editor-toolbar">
        <button type="button" className="btn-bold">B</button>
        <button type="button" className="btn-italic">I</button>
        <button type="button" className="btn-tag">#tag</button>
      </div>
      <textarea
        value={content}
        onChange={(e) => setContent(e.target.value)}
        placeholder="Type your notes in markdown..."
        className="editor-textarea"
      />
    </div>
  );
}
`,
  "tags.js": `export const tags = [
  { id: "idea", name: "idea", color: "#f29cb0" },
  { id: "todo", name: "todo", color: "#7bc490" },
  { id: "research", name: "research", color: "#7ea6d6" },
];

export function filterNotesByTag(notes, tagId) {
  if (!tagId) return notes;
  return notes.filter((note) => note.tags && note.tags.includes(tagId));
}
`,
  "server.js": `import express from "express";

const app = express();
app.get("/", (req, res) => res.send("GitVerse API is running"));
app.listen(3000, () => console.log("Server listening on port 3000"));
`,
  "listings.js": `export const listings = [
  { id: 1, title: "Lofi Kyoto Teahouse", pricePerNight: 120, city: "Kyoto" },
  { id: 2, title: "Tokyo Rain Studio Loft", pricePerNight: 165, city: "Tokyo" },
];
`,
  "review.js": `export const review = {
  rating: 5,
  comment: "Super quiet atmosphere, lightning fast MinIO snapshot sync!",
  author: "demo",
};
`,
  "peer.js": `export const peer = new RTCPeerConnection({
  iceServers: [{ urls: "stun:stun.l.google.com:19302" }],
});
export const mute = (track) => { if (track) track.enabled = false; };
`,
  ".gitignore": `node_modules
.env
.DS_Store
dist
`,
};

export const SEEDED_FILE_CONTENTS_BY_REPO = {
  "repo-dsa-java": {
    "README.md": `# Data Structures and Algorithms in Java

Java implementations of fundamental data structures and graph algorithms.

## Included algorithms
- Binary search
- Linked list operations
- Breadth-first search and depth-first search
- Dijkstra's shortest-path algorithm

Compile a solution with \`javac FileName.java\`, then run it with \`java FileName\`.
`,
    "BinarySearch.java": `public class BinarySearch {
    public static int search(int[] values, int target) {
        int low = 0;
        int high = values.length - 1;
        while (low <= high) {
            int middle = low + (high - low) / 2;
            if (values[middle] == target) return middle;
            if (values[middle] < target) low = middle + 1;
            else high = middle - 1;
        }
        return -1;
    }
}
`,
    "LinkedList.java": `public class LinkedList {
    private static class Node {
        int value;
        Node next;
        Node(int value) { this.value = value; }
    }

    private Node head;
    public void add(int value) {
        Node node = new Node(value);
        node.next = head;
        head = node;
    }
}
`,
    "Graph.java": `import java.util.ArrayList;
import java.util.List;

public class Graph {
    private final List<List<Integer>> edges;
    public Graph(int vertices) {
        edges = new ArrayList<>();
        for (int i = 0; i < vertices; i++) edges.add(new ArrayList<>());
    }
    public void addEdge(int from, int to) { edges.get(from).add(to); }
}
`,
    "Dijkstra.java": `import java.util.Arrays;

public class Dijkstra {
    public static int[] distances(int[][] weights, int source) {
        int[] distance = new int[weights.length];
        Arrays.fill(distance, Integer.MAX_VALUE);
        distance[source] = 0;
        return distance;
    }
}
`,
  },
};

/**
 * Helper to find repo by id or name
 */
export function getRepoById(repoId) {
  if (!repoId) return SEEDED_USER_REPOS[0];
  const cleanId = String(repoId).toLowerCase();
  return (
    SEEDED_USER_REPOS.find(
      (r) =>
        r._id === repoId ||
        r.name.toLowerCase() === cleanId ||
        `repo-${r.name.toLowerCase()}` === cleanId,
    ) ||
    SEEDED_COMMUNITY_REPOS.find(
      (r) =>
        r._id === repoId ||
        r.name.toLowerCase() === cleanId ||
        `repo-${r.name.toLowerCase()}` === cleanId,
    ) ||
    SEEDED_USER_REPOS[0]
  );
}

/**
 * Helper to get commits for repo
 */
export function getCommitsForRepo(repoId) {
  const repo = getRepoById(repoId);
  const key = repo?._id || "repo-notemind";
  return SEEDED_COMMITS[key] || SEEDED_COMMITS["repo-notemind"] || [];
}

/**
 * Aggregated object for backwards-compatibility
 */
export const seededData = {
  currentUser: CURRENT_USER,
  repositories: SEEDED_USER_REPOS,
  communityRepositories: SEEDED_COMMUNITY_REPOS,
  exploreFeed: SEEDED_EXPLORE_FEED,
  changelogUpdates: SEEDED_CHANGELOG_UPDATES,
  issues: SEEDED_ISSUES_AND_COLLAB,
  channels: SEEDED_CHANNELS,
  commits: SEEDED_COMMITS,
  fileContents: SEEDED_FILE_CONTENTS,
};
