import { useState, useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import {
  HomeIcon,
  DocumentDuplicateIcon,
  ChatBubbleLeftRightIcon,
  CommandLineIcon,
  UserGroupIcon,
  ArrowUpIcon,
} from "@heroicons/react/24/outline";

import {
  motion,
  AnimatePresence,
  MotionConfig,
  useScroll,
  useSpring,
  useTransform,
  useMotionValue,
  useReducedMotion,
  useMotionValueEvent,
} from "framer-motion";

import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import "./landing.css";
import GitVerseLogo from "../shared/GitVerseLogo";

gsap.registerPlugin(ScrollTrigger);

const EASE = [0.22, 1, 0.36, 1];

// Pinned stages run on desktop viewports
const PIN_QUERY = "(min-width: 1024px)";

// TODO: point this at your real app route (e.g. "/login" or "/dashboard")
const APP_HREF = "/auth";

// --- DOCK ITEMS (Heroicons) ---
const DOCK_ITEMS = [
  { id: "top", label: "Home", icon: <HomeIcon className="w-[22px] h-[22px]" /> },
  {
    id: "snapshots",
    label: "Snapshots & Diffs",
    icon: <DocumentDuplicateIcon className="w-[22px] h-[22px]" />,
  },
  {
    id: "rooms",
    label: "Chat & WebRTC",
    icon: <ChatBubbleLeftRightIcon className="w-[22px] h-[22px]" />,
  },
  {
    id: "cli",
    label: "gitv CLI",
    icon: <CommandLineIcon className="w-[22px] h-[22px]" />,
  },
  {
    id: "roles",
    label: "Roles",
    icon: <UserGroupIcon className="w-[22px] h-[22px]" />,
  },
];

// Dot-grid background layer; GSAP moves it for the parallax effect.
function DotLayer() {
  return <div className="gv-dots" aria-hidden="true" />;
}

// --- PIXEL CHECKMARK & DASH ---
function Tick({ active, color = "var(--matcha-accent)", delay = 0 }) {
  if (!active) {
    return (
      <span
        role="img"
        className="inline-flex items-center justify-center w-6 h-6 gv-font-mono text-sm opacity-45"
        aria-label="Not included"
      >
        —
      </span>
    );
  }

  return (
    <motion.span
      role="img"
      initial={{ scale: 0.3, opacity: 0 }}
      whileInView={{ scale: 1, opacity: 1 }}
      viewport={{ once: true, amount: "some" }}
      transition={{ type: "spring", stiffness: 520, damping: 22, delay }}
      className="inline-flex items-center justify-center w-6 h-6 border-2"
      style={{
        backgroundColor: color,
        borderColor: "var(--border)",
        color: "#ffffff",
      }}
      aria-label="Included"
    >
      <svg
        width="14"
        height="14"
        viewBox="0 0 12 12"
        shapeRendering="crispEdges"
        aria-hidden="true"
      >
        <path d="M2 6H4V8H5V6H7V4H9V2H11V4H9V6H7V8H5V10H3V8H2V6Z" fill="currentColor" />
      </svg>
    </motion.span>
  );
}

// --- DATA ---
const CLI_STEPS = [
  {
    title: "Connect",
    description: "Sign in, link a repo, start the server.",
    commands: [
      { cmd: "gitv login", desc: "Log in to GitVerse" },
      { cmd: "gitv whoami", desc: "Show linked repository and login status" },
      {
        cmd: "gitv init <repoId> --api <apiUrl>",
        desc: "Link this folder to an existing repository",
      },
      { cmd: "gitv launch", desc: "Launching the server" },
    ],
    terminal: [
      "$ gitv login",
      "✓ Logged in to GitVerse",
      "$ gitv whoami",
      "✓ @arjun · arjun/komorebi-core",
      "$ gitv init <repoId> --api <apiUrl>",
      "✓ Linked folder to repository <repoId>",
      "$ gitv launch",
      "✓ Launching the server on :3000",
    ],
  },
  {
    title: "Record",
    description: "Stage files and commit them with a message.",
    commands: [
      { cmd: "gitv add <file>", desc: "Add a file to the repository" },
      {
        cmd: 'gitv commit "message"',
        desc: "Commit staged files with a message",
      },
    ],
    terminal: [
      "$ gitv add src/rtc/peerMesh.js",
      "✓ Staged src/rtc/peerMesh.js",
      '$ gitv commit "feat: rtc screen share"',
      "✓ 4b19e02 committed",
    ],
  },
  {
    title: "Clone",
    description:
      "Copy a repository into a new folder in one command. It sets up the folder, asks you to sign in, and pulls every file.",
    commands: [
      {
        cmd: "gitv clone <repoId> --api <url>",
        desc: "Create the folder, link it and pull all files",
      },
      {
        cmd: "gitv login",
        desc: "Prompted automatically during clone if needed",
      },
    ],
    terminal: [
      "$ gitv clone 64f1c0ab12cd34ef56a7b8c9 --api https://gitverse-xoti.onrender.com",
      '✓ Cloning into "my-project"',
      "✓ Repository linked to 64f1c0ab12cd34ef56a7b8c9",
      "✓ Logged in successfully",
      "✓ Pulled index.js (3a9f...)",
      "✓ Pull complete",
    ],
  },
  {
    title: "Sync",
    description: "Send your work up, bring teammates' work down.",
    commands: [
      { cmd: "gitv push", desc: "Push changes to the remote repository" },
      { cmd: "gitv pull", desc: "Pull changes from the remote repository" },
    ],
    terminal: [
      "$ gitv push",
      "✓ Pushed 4b19e02 to origin",
      "$ gitv pull",
      "✓ Up to date with origin",
    ],
  },

  {
    title: "Rewind",
    description: "Read the history and roll back to any commit.",
    commands: [
      { cmd: "gitv log", desc: "Show local commit history" },
      {
        cmd: "gitv revert <commitHashID>",
        desc: "Revert changes to a specific commit",
      },
    ],
    terminal: [
      "$ gitv log",
      "✓ 4b19e02 feat: rtc screen share",
      "$ gitv revert 4b19e02",
      "✓ Reverted to 4b19e02",
    ],
  },
  {
    title: "Help",
    description:
      "First time? Run npm run setup inside the backend folder to get the gitv command, then check it works.",
    commands: [
      { cmd: "gitv --help", desc: "List every command and its options" },
      { cmd: "gitv --version", desc: "Print the installed gitv version" },
    ],
    terminal: [
      "$ npm run setup",
      "✓ gitv command installed",
      "$ gitv --version",
      "✓ gitv 1.0.0",
      "$ gitv --help",
      "✓ Usage: gitv <command> [options]",
    ],
  },
];

const ROOM_PEERS = [
  { name: "Arjun (Owner)", status: "Screen Share", caps: ["Screen share"] },
  { name: "Meera (Collab)", status: "Audio + Video", caps: ["Camera", "Mic"] },
  { name: "Kabir (Collab)", status: "In-Call Chat", caps: ["In-call chat"] },
];

const ROOM_SCENES = [
  {
    channel: "#general",
    message: {
      user: "@meera",
      text: "Pushed snapshot 8f3c91a with --review for owner sign-off.",
    },
  },
  {
    channel: "#collab-requests",
    message: {
      user: "@devika",
      text: "Requested Collaborator role on arjun/komorebi-engine.",
    },
  },
  {
    channel: "#release-v2",
    message: {
      user: "@arjun",
      text: "Created lowercase channel #release-v2 for snapshot freeze.",
    },
  },
];

const FILE_CHANGES = [
  { path: "src/sockets/revokeAccess.js", add: 6, del: 2 },
  { path: "src/rtc/peerMesh.js", add: 94, del: 11 },
  { path: "src/sockets/channels.js", add: 62, del: 8 },
  { path: "README.md", add: 31, del: 0 },
];

const ROLE_MATRIX = [
  { feature: "Browse snapshots & diffs", viewer: true, collab: true, owner: true },
  { feature: "Read, star, see live calls", viewer: true, collab: true, owner: true },
  { feature: "Push & request review", viewer: false, collab: true, owner: true },
  { feature: "Chat & join calls", viewer: false, collab: true, owner: true },
  { feature: "Approve or revoke access", viewer: false, collab: false, owner: true },
  {
    feature: "Revert, visibility, channels",
    viewer: false,
    collab: false,
    owner: true,
  },
];

const CALL_CAPABILITIES = ["Camera", "Mic", "Screen share", "In-call chat"];

// --- MOTION PRIMITIVES ---
function RevealBlock({ children, delay = 0, className = "" }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: "some" }}
      transition={{ duration: 0.55, delay, ease: EASE }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

// --- SECTION HEADER: title, accent phrase, one muted line, short drawn rule ---
function SectionHeader({ title, highlight, children }) {
  const i = highlight ? title.indexOf(highlight) : -1;
  const before = i >= 0 ? title.slice(0, i) : title;
  const mark = i >= 0 ? highlight : "";
  const after = i >= 0 ? title.slice(i + highlight.length) : "";

  return (
    <RevealBlock className="space-y-3">
      <h2
        className="gv-font-pixel text-4xl sm:text-5xl lg:text-6xl font-bold leading-[1.05] tracking-tight"
        style={{ color: "var(--fg)" }}
      >
        {before}
        <span style={{ color: "var(--accent)" }}>{mark}</span>
        {after}
      </h2>

      {children && (
        <p
          className="text-base sm:text-lg leading-relaxed max-w-2xl"
          style={{ color: "var(--fg-muted)" }}
        >
          {children}
        </p>
      )}

      <motion.div
        className="h-1 w-24 origin-left"
        style={{ backgroundColor: "var(--accent)" }}
        initial={{ scaleX: 0 }}
        whileInView={{ scaleX: 1 }}
        viewport={{ once: true }}
        transition={{ duration: 0.6, ease: EASE }}
      />
    </RevealBlock>
  );
}

function SplitHeading({
  as: Tag = "h2",
  text,
  className = "",
  immediate = false,
  delay = 0,
}) {
  const MotionTag = motion[Tag];
  const words = text.split(" ");

  const trigger = immediate
    ? { animate: "show" }
    : { whileInView: "show", viewport: { once: true, amount: "some" } };

  return (
    <MotionTag
      className={className}
      initial="hide"
      {...trigger}
      transition={{ staggerChildren: 0.045, delayChildren: delay }}
      aria-label={text}
    >
      {words.map((w, i) => (
        <span
          key={i}
          className="inline-block overflow-hidden align-bottom pb-[0.08em]"
          aria-hidden="true"
        >
          <motion.span
            className="inline-block"
            variants={{ hide: { y: "110%" }, show: { y: "0%" } }}
            transition={{ duration: 0.6, ease: EASE }}
          >
            {w}
            {i < words.length - 1 ? "\u00A0" : ""}
          </motion.span>
        </span>
      ))}
    </MotionTag>
  );
}

function ProgressSegment({ progress, index, count = 4, color }) {
  const scaleX = useTransform(progress, [index / count, (index + 1) / count], [0, 1], {
    clamp: true,
  });
  return (
    <div className="flex-1 h-full">
      <motion.div
        className="h-full origin-left"
        style={{ scaleX, backgroundColor: color }}
      />
    </div>
  );
}

function StageProgressStrip({ progress, count }) {
  return (
    <div className="flex gap-1.5 h-2.5" aria-hidden="true">
      {Array.from({ length: count }, (_, i) => (
        <div
          key={i}
          className="flex-1 h-full border-2 overflow-hidden"
          style={{
            borderColor: "var(--border)",
            backgroundColor: "var(--surface-alt)",
          }}
        >
          <ProgressSegment
            progress={progress}
            index={i}
            count={count}
            color="var(--accent)"
          />
        </div>
      ))}
    </div>
  );
}

function ChangeBar({ add, del, delay = 0 }) {
  const total = add + del;
  const green =
    total === 0
      ? 0
      : Math.min(
          del > 0 ? 4 : 5,
          Math.max(add > 0 ? 1 : 0, Math.round((add / total) * 5)),
        );
  const red = del > 0 ? 5 - green : 0;
  const blocks = Array.from({ length: 5 }, (_, i) =>
    i < green ? "#7ad665" : i < green + red ? "#ff759b" : "var(--surface-alt)",
  );

  return (
    <div className="flex gap-1" aria-hidden="true">
      {blocks.map((c, i) => (
        <motion.span
          key={i}
          className="block w-3 h-3 origin-bottom"
          style={{ backgroundColor: c }}
          initial={{ scaleY: 0 }}
          whileInView={{ scaleY: 1 }}
          viewport={{ once: true, amount: "some" }}
          transition={{ duration: 0.2, delay: delay + i * 0.07, ease: "easeOut" }}
        />
      ))}
    </div>
  );
}

// --- TERMINAL ---
function Terminal({ lines, runKey }) {
  const reduce = useReducedMotion();
  const [out, setOut] = useState([]);

  useEffect(() => {
    if (reduce) {
      setOut(lines);
      return undefined;
    }

    let cancelled = false;
    let timer;
    let li = 0;
    let ci = 0;

    setOut([]);

    const tick = () => {
      if (cancelled || li >= lines.length) return;
      const line = lines[li];

      if (line.startsWith("$")) {
        ci += 1;
        const row = li;
        const text = line.slice(0, ci);
        setOut((prev) => {
          const next = prev.slice(0, row);
          next[row] = text;
          return next;
        });
        if (ci >= line.length) {
          li += 1;
          ci = 0;
          timer = setTimeout(tick, 240);
        } else {
          timer = setTimeout(tick, 16);
        }
      } else {
        const row = li;
        setOut((prev) => {
          const next = prev.slice(0, row);
          next[row] = line;
          return next;
        });
        li += 1;
        timer = setTimeout(tick, 140);
      }
    };

    timer = setTimeout(tick, 140);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [runKey, reduce, lines]);

  return (
    <div
      className="p-4 border-2 gv-font-mono text-xs space-y-1.5 min-h-[196px]"
      style={{
        borderColor: "var(--border)",
        backgroundColor: "#0e0a0c",
        color: "#fff5f8",
      }}
      aria-live="off"
    >
      {out.map((line, i) => (
        <div
          key={i}
          style={{
            color: line.startsWith("$")
              ? "#ff8b52"
              : line.startsWith("✓")
                ? "#7ad665"
                : "#6bb2ff",
          }}
        >
          {line}
          {i === out.length - 1 && <span className="gv-caret" />}
        </div>
      ))}
    </div>
  );
}

// --- PINNING HOOKS ---
function usePinned() {
  const [fits, setFits] = useState(
    () => typeof window !== "undefined" && window.matchMedia(PIN_QUERY).matches,
  );
  useEffect(() => {
    const mq = window.matchMedia(PIN_QUERY);
    const onChange = () => setFits(mq.matches);
    onChange();
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);
  return fits; // pinning is layout, not motion, so reduced-motion users still get it
}

// GSAP pins the section itself (works regardless of ancestor overflow),
// and maps scroll progress to the active subsection.
function createStagePin({ trigger, count, progress, setStage, refreshPriority }) {
  return ScrollTrigger.create({
    trigger,
    pin: true,
    pinSpacing: true,
    refreshPriority,
    start: "top top",
    end: () => `+=${window.innerHeight * count}`,
    invalidateOnRefresh: true,
    onUpdate: (self) => {
      progress.set(self.progress);
      const idx = Math.min(count - 1, Math.max(0, Math.floor(self.progress * count)));
      setStage((prev) => (prev === idx ? prev : idx));
    },
    onLeave: () => {
      progress.set(1);
      setStage(count - 1);
    },
    onLeaveBack: () => {
      progress.set(0);
      setStage(0);
    },
  });
}

function CumulativeStageList({
  items,
  activeIndex,
  pinned,
  reduce,
  getKey,
  renderHeader,
  renderBody,
  itemClassName = "border-2",
  getItemStyle,
}) {
  return (
    <div className="space-y-2">
      {items.map((item, idx) => {
        if (pinned && idx > activeIndex) return null;
        const isOpen = !pinned || idx === activeIndex;

        return (
          <motion.div
            key={getKey(item)}
            initial={reduce ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={reduce ? { duration: 0 } : { duration: 0.45, ease: EASE }}
            className={itemClassName}
            style={getItemStyle(isOpen)}
          >
            {renderHeader(item, isOpen)}
            {isOpen && (
              <motion.div
                initial={reduce ? false : { height: 0, opacity: 0, y: 12 }}
                animate={{ height: "auto", opacity: 1, y: 0 }}
                transition={reduce ? { duration: 0 } : { duration: 0.45, ease: EASE }}
                className="overflow-hidden"
              >
                {renderBody(item)}
              </motion.div>
            )}
          </motion.div>
        );
      })}
    </div>
  );
}

// --- FLOATING DOCK ---
function Dock({ visible, activeNav }) {
  return (
    <AnimatePresence>
      {visible && (
        <motion.nav
          aria-label="Primary"
          className="gv-dock"
          initial={{ y: 90, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 90, opacity: 0 }}
          transition={{ type: "spring", stiffness: 380, damping: 32 }}
        >
          {DOCK_ITEMS.map((item) => {
            const current = (activeNav ?? "top") === item.id;
            return (
              <a
                key={item.id}
                href={`#${item.id}`}
                className="gv-dock-item"
                data-label={item.label}
                aria-label={item.label}
                aria-current={current ? "true" : undefined}
              >
                {current && (
                  <motion.span
                    layoutId="dock-pill"
                    className="gv-dock-pill"
                    transition={{ type: "spring", stiffness: 480, damping: 38 }}
                  />
                )}
                <span className="relative inline-flex">{item.icon}</span>
              </a>
            );
          })}
        </motion.nav>
      )}
    </AnimatePresence>
  );
}

export default function LandingPage() {
  const [activeCli, setActiveCli] = useState(0);
  const [activeRoom, setActiveRoom] = useState(0);
  const [activeNav, setActiveNav] = useState(null);
  const [dockVisible, setDockVisible] = useState(false);
  const [selectedFile, setSelectedFile] = useState(null);

  const { scrollY, scrollYProgress } = useScroll();

  useMotionValueEvent(scrollY, "change", (y) => {
    const show = y > window.innerHeight * 0.55;
    setDockVisible((p) => (p === show ? p : show));
  });

  const cliSectionRef = useRef(null);
  const roomsSectionRef = useRef(null);

  const reduce = useReducedMotion();
  const pinned = usePinned();

  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 180,
    damping: 28,
    restDelta: 0.001,
  });

  const roomProgress = useMotionValue(0);
  const cliProgress = useMotionValue(0);

  useEffect(() => {
    const ctx = gsap.context(() => {
      if (pinned) {
        if (roomsSectionRef.current) {
          createStagePin({
            trigger: roomsSectionRef.current,
            count: ROOM_SCENES.length,
            progress: roomProgress,
            setStage: setActiveRoom,
            refreshPriority: 2,
          });
        }
        if (cliSectionRef.current) {
          createStagePin({
            trigger: cliSectionRef.current,
            count: CLI_STEPS.length,
            progress: cliProgress,
            setStage: setActiveCli,
            refreshPriority: 1,
          });
        }
        ScrollTrigger.sort();
        ScrollTrigger.refresh();
      } else {
        roomProgress.set(0);
        cliProgress.set(0);
      }

      ScrollTrigger.create({
        trigger: "#top",
        start: "top 40%",
        end: "bottom 40%",
        onEnter: () => setActiveNav(null),
        onEnterBack: () => setActiveNav(null),
      });

      ["snapshots", "rooms", "cli", "roles"].forEach((id) => {
        const el = document.getElementById(id);
        if (!el) return;

        // pinned sections are wrapped in a .pin-spacer; track that instead
        const host = el.parentElement?.classList.contains("pin-spacer")
          ? el.parentElement
          : el;

        ScrollTrigger.create({
          trigger: host,
          start: "top 40%",
          end: "bottom 40%",
          onEnter: () => setActiveNav(id),
          onEnterBack: () => setActiveNav(id),
        });
      });

      if (!reduce) {
        // pinned sections don't move, so they skip the dot parallax
        gsap.utils.toArray(".gv-section:not([data-stage])").forEach((sec) => {
          const layer = sec.querySelector(".gv-dots");
          if (!layer) return;

          gsap.fromTo(
            layer,
            { y: 0 },
            {
              y: 96,
              ease: "none",
              scrollTrigger: {
                trigger: sec,
                start: "top bottom",
                end: "bottom top",
                scrub: 0.6,
              },
            },
          );
        });
      }
    });

    if (document.fonts?.ready) {
      document.fonts.ready.then(() => {
        ScrollTrigger.sort();
        ScrollTrigger.refresh();
      });
    }
    const raf = requestAnimationFrame(() => {
      ScrollTrigger.sort();
      ScrollTrigger.refresh();
    });

    return () => {
      cancelAnimationFrame(raf);
      ctx.revert();
    };
  }, [reduce, pinned, roomProgress, cliProgress]);

  const segColors = [
    "var(--matcha-accent)",
    "var(--rainy-accent)",
    "var(--sunset-accent)",
    "var(--sakura-accent)",
  ];

  const litCapabilities = new Set(
    ROOM_PEERS.filter((_, idx) => !pinned || idx <= activeRoom).flatMap((p) => p.caps),
  );

  return (
    <MotionConfig reducedMotion="user">
      <div className="gv-font-sans min-h-screen">
        {/* FOUR-SEGMENT SCROLL PROGRESS BAR */}
        <div className="fixed top-0 left-0 right-0 z-50 h-1.5 flex" aria-hidden="true">
          {segColors.map((c, i) => (
            <ProgressSegment key={c} progress={smoothProgress} index={i} color={c} />
          ))}
        </div>

        {/* FLOATING BOTTOM DOCK */}
        <Dock visible={dockVisible} activeNav={activeNav} />

        {/* ============================================================
            1. HERO
        ============================================================ */}
        <section
          id="top"
          className="sec-matcha-light gv-section relative h-[100svh] flex flex-col justify-center px-6 overflow-hidden"
        >
          <DotLayer />

          <div className="max-w-4xl mx-auto text-center space-y-6">
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.5, ease: EASE }}
              className="inline-flex items-center gap-3 px-4 py-2 border-2 mx-auto"
              style={{
                borderColor: "var(--border)",
                backgroundColor: "var(--surface)",
                boxShadow: "4px 4px 0 var(--border)",
              }}
            >
              <span className="gv-bob inline-flex">
                <GitVerseLogo showName={false} iconClassName="w-7 h-7 sm:w-8 sm:h-8" />
              </span>
              <span className="gv-font-pixel text-xl font-bold tracking-tight">
                GitVerse
              </span>
            </motion.div>

            <SplitHeading
              as="h1"
              immediate
              delay={0.12}
              text="Version control with built-in collaboration: real-time channels, WebRTC meetings and a custom CLI."
              className="gv-font-pixel text-4xl sm:text-5xl lg:text-[4rem] font-bold leading-[1.06] tracking-tight"
            />

            <motion.p
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.32, ease: EASE }}
              className="text-base sm:text-lg max-w-xl mx-auto"
              style={{ color: "var(--fg-muted)" }}
            >
              Snapshots, diffs, live channels and P2P calls, all from the{" "}
              <code>gitv</code> CLI.
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.44, ease: EASE }}
              className="flex flex-wrap items-center justify-center gap-4 pt-1"
            >
              <Link to={APP_HREF} className="gv-btn gv-btn-accent px-7 py-3 text-base">
                Launch App
              </Link>
              <a href="#cli" className="gv-btn gv-btn-surface px-7 py-3 text-base">
                Inspect gitv CLI
              </a>
            </motion.div>
          </div>

          <motion.svg
            aria-hidden="true"
            width="24"
            height="24"
            viewBox="0 0 12 12"
            shapeRendering="crispEdges"
            className="absolute bottom-6 left-1/2 -ml-3"
            animate={reduce ? undefined : { y: [0, 8, 0] }}
            transition={{ duration: 1.4, repeat: Infinity, ease: "easeInOut" }}
          >
            <path d="M1 3H3V5H5V7H7V5H9V3H11V5H9V7H7V9H5V7H3V5H1V3Z" fill="var(--fg)" />
          </motion.svg>
        </section>

        {/* ============================================================
    2. SNAPSHOTS & DIFFS
    ============================================================ */}
        <section id="snapshots" className="sec-rainy-dark gv-section py-20 px-6">
          <DotLayer />

          <div className="max-w-6xl mx-auto space-y-8">
            <SectionHeader title="Every commit, one snapshot." highlight="one snapshot">
              Review diffs file by file, sign off with --review, and revert without
              clobbering newer work.
            </SectionHeader>

            <div className="grid lg:grid-cols-12 gap-8 items-stretch">
              {/* LEFT: SNAPSHOT FILE TREE + INTERACTIVE DIFF */}
              <RevealBlock className="lg:col-span-7 gv-box p-6 flex flex-col justify-between space-y-5">
                {/* Commit Header */}
                <div
                  className="pb-4 border-b-2 space-y-2"
                  style={{ borderColor: "var(--border)" }}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-3">
                      <h3 className="gv-font-pixel text-2xl font-bold">
                        Snapshot 8f3c91a
                      </h3>
                      <span
                        className="gv-font-mono text-xs px-2 py-0.5 border"
                        style={{
                          borderColor: "var(--border)",
                          backgroundColor: "var(--surface-alt)",
                          color: "var(--accent)",
                        }}
                      >
                        main · {FILE_CHANGES.length} files
                      </span>
                    </div>
                    <span className="gv-font-mono text-xs font-bold">
                      <span style={{ color: "#7ad665" }}>+193</span>{" "}
                      <span style={{ color: "#ff759b" }}>-21</span>
                    </span>
                  </div>
                  <p className="gv-font-mono text-xs opacity-75">
                    feat(sockets): disconnect active room sockets immediately on access
                    revoke
                  </p>
                </div>

                {/* File Tree */}
                <ul className="divide-y-2" style={{ borderColor: "var(--border)" }}>
                  {FILE_CHANGES.map((f, i) => {
                    const isSelected =
                      (selectedFile ?? FILE_CHANGES[0]?.path) === f.path;
                    return (
                      <li
                        key={f.path}
                        onClick={() => setSelectedFile(f.path)}
                        className="gv-row grid grid-cols-12 items-center gap-3 py-3 px-2.5 cursor-pointer transition-colors"
                        style={{
                          borderColor: "var(--border)",
                          backgroundColor: isSelected
                            ? "var(--surface-alt)"
                            : "transparent",
                        }}
                      >
                        <span className="col-span-12 sm:col-span-6 gv-font-mono text-xs sm:text-sm font-bold break-all flex items-center gap-2">
                          <span
                            style={{
                              color: "var(--accent)",
                              opacity: isSelected ? 1 : 0,
                            }}
                          >
                            ▸
                          </span>
                          {f.path}
                        </span>
                        <span className="col-span-6 sm:col-span-3 gv-font-mono text-xs font-bold">
                          <span style={{ color: "#7ad665" }}>+{f.add}</span>{" "}
                          <span style={{ color: "#ff759b" }}>-{f.del}</span>
                        </span>
                        <span className="col-span-6 sm:col-span-3 flex sm:justify-end">
                          <ChangeBar add={f.add} del={f.del} delay={i * 0.1} />
                        </span>
                      </li>
                    );
                  })}
                </ul>

                {/* Diff Preview */}
                {(() => {
                  const activeFile =
                    FILE_CHANGES.find((f) => f.path === selectedFile) ??
                    FILE_CHANGES[0];
                  const diffLines = activeFile?.diff ?? [
                    { type: "del", num: "14", code: "// Wait for 1h JWT expiry" },
                    {
                      type: "add",
                      num: "14",
                      code: "const sockets = await io.in(roomKey).fetchSockets();",
                    },
                    {
                      type: "add",
                      num: "15",
                      code: "sockets.forEach((s) => s.disconnect(true));",
                    },
                  ];

                  return (
                    <div
                      className="p-3.5 border-2 gv-font-mono text-xs space-y-1 overflow-x-auto"
                      style={{
                        borderColor: "var(--border)",
                        backgroundColor: "var(--bg)",
                      }}
                    >
                      <div
                        className="flex justify-between pb-2 mb-1 border-b opacity-75"
                        style={{ borderColor: "var(--border)" }}
                      >
                        <span>{activeFile?.path ?? "src/sockets/revokeAccess.js"}</span>
                        <span>@@ -14,4 +14,6 @@</span>
                      </div>
                      {diffLines.map((line, idx) => {
                        const isAdd = line.type === "add";
                        return (
                          <div
                            key={idx}
                            className="px-2 py-0.5 flex gap-3 whitespace-pre"
                            style={{
                              backgroundColor: isAdd
                                ? "rgba(122,214,101,0.18)"
                                : "rgba(255,117,155,0.18)",
                              color: isAdd ? "#c2f7b5" : "#ffc2d1",
                            }}
                          >
                            <span className="opacity-50 select-none w-5 text-right">
                              {line.num}
                            </span>
                            <span className="select-none">{isAdd ? "+" : "-"}</span>
                            <span>{line.code}</span>
                          </div>
                        );
                      })}
                    </div>
                  );
                })()}
              </RevealBlock>

              {/* RIGHT: REVIEW AND REVERT */}
              <div className="lg:col-span-5 flex flex-col gap-6">
                {/* Card 1: --review Sign-Off */}
                <RevealBlock
                  delay={0.1}
                  className="gv-box gv-lift p-6 flex flex-col justify-between space-y-4 flex-1"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="gv-font-pixel text-2xl font-bold">
                        --review Sign-Off
                      </h3>
                      <span
                        className="gv-font-mono text-xs font-bold px-2 py-0.5 border"
                        style={{
                          color: "#7ad665",
                          borderColor: "rgba(122,214,101,0.4)",
                          backgroundColor: "rgba(122,214,101,0.1)",
                        }}
                      >
                        ✓ REVIEWED
                      </span>
                    </div>
                    <p className="text-sm opacity-80 leading-relaxed">
                      Flag sensitive snapshots during push so teammates can inspect
                      hunks and attach cryptographic sign-offs before merge.
                    </p>
                  </div>

                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between gv-font-mono text-xs opacity-75 px-1">
                      <span>Signed by @maya, @devon</span>
                      <span>2/2 approvals</span>
                    </div>
                    <div
                      className="px-3 py-2.5 border-2 gv-font-mono text-xs flex justify-between gap-2"
                      style={{
                        borderColor: "var(--border)",
                        backgroundColor: "var(--surface-alt)",
                      }}
                    >
                      <span>$ gitv push --review</span>
                      <span style={{ color: "#7ad665" }}>→ #general notified</span>
                    </div>
                  </div>
                </RevealBlock>

                {/* Card 2: Conflict-Safe Revert */}
                <RevealBlock
                  delay={0.18}
                  className="gv-box gv-lift p-6 flex flex-col justify-between space-y-4 flex-1"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="gv-font-pixel text-2xl font-bold">
                        Conflict-Safe Revert
                      </h3>
                      <span
                        className="gv-font-mono text-xs font-bold px-2 py-0.5 border"
                        style={{
                          color: "#ff759b",
                          borderColor: "rgba(255,117,155,0.4)",
                          backgroundColor: "rgba(255,117,155,0.1)",
                        }}
                      >
                        409 GUARDED
                      </span>
                    </div>
                    <p className="text-sm opacity-80 leading-relaxed">
                      Before rolling back any snapshot, GitVerse checks downstream
                      commits and blocks stale overwrites if a file moved forward.
                    </p>
                  </div>

                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between gv-font-mono text-xs opacity-75 px-1">
                      <span>Target: 8f3c91a</span>
                      <span>HEAD: 9c10d4e</span>
                    </div>
                    <div
                      className="px-3 py-2.5 border-2 gv-font-mono text-xs flex justify-between gap-2"
                      style={{
                        borderColor: "var(--border)",
                        backgroundColor: "var(--surface-alt)",
                      }}
                    >
                      <span>file touched in 9c10d4e</span>
                      <span style={{ color: "#ff759b" }}>→ 409 Conflict</span>
                    </div>
                  </div>
                </RevealBlock>
              </div>
            </div>
          </div>
        </section>
        {/* ============================================================
            3. CHAT & WEBRTC ROOMS  (pinned by GSAP: 100vh of scroll per channel)
        ============================================================ */}
        <section
          id="rooms"
          ref={roomsSectionRef}
          data-stage={pinned ? "" : undefined}
          className={`sec-sunset-light gv-section px-6 ${
            pinned ? "h-screen overflow-hidden flex flex-col justify-center" : "py-20"
          }`}
        >
          <DotLayer />

          <div
            className={`max-w-6xl mx-auto w-full ${
              pinned ? "gv-stage-inner" : "space-y-6"
            }`}
          >
            <SectionHeader
              title="Chat and call inside the repo."
              highlight="inside the repo"
            >
              Repo-scoped channels and P2P meetings, gated by the role you hold.
            </SectionHeader>

            <RevealBlock className="gv-box gv-split-window grid lg:grid-cols-2 divide-y-2 lg:divide-y-0 lg:divide-x-2">
              {/* LEFT: REPO CHANNELS */}
              <div
                className="p-5 flex flex-col justify-between space-y-4"
                style={{ borderColor: "var(--border)" }}
              >
                <div className="space-y-3">
                  <div
                    className="flex items-center justify-between border-b-2 pb-2.5"
                    style={{ borderColor: "var(--border)" }}
                  >
                    <h3 className="gv-font-pixel text-2xl font-bold">
                      Socket.IO Channels
                    </h3>
                    <span
                      className="gv-font-mono text-xs font-bold"
                      style={{ color: "var(--accent)" }}
                    >
                      REPO-SCOPED
                    </span>
                  </div>

                  {pinned && (
                    <StageProgressStrip
                      progress={roomProgress}
                      count={ROOM_SCENES.length}
                    />
                  )}

                  <CumulativeStageList
                    items={ROOM_SCENES}
                    activeIndex={activeRoom}
                    pinned={pinned}
                    reduce={reduce}
                    getKey={(scene) => scene.channel}
                    getItemStyle={(isOpen) => ({
                      borderColor: "var(--border)",
                      backgroundColor: isOpen ? "var(--surface-alt)" : "var(--surface)",
                    })}
                    renderHeader={(scene, isOpen) => (
                      <div className="flex items-center justify-between px-3 py-2">
                        <span
                          className="gv-font-mono text-xs font-bold"
                          style={{ color: isOpen ? "var(--accent)" : "var(--fg)" }}
                        >
                          {scene.channel}
                        </span>
                        {isOpen ? (
                          <span className="gv-font-mono text-xs font-bold opacity-75">
                            {scene.message.user}
                          </span>
                        ) : (
                          <Tick active color="var(--accent)" />
                        )}
                      </div>
                    )}
                    renderBody={(scene) => (
                      <p
                        className="px-3 pb-2.5 pt-2 text-sm leading-snug border-t-2"
                        style={{ borderColor: "var(--border)" }}
                      >
                        {scene.message.text}
                      </p>
                    )}
                  />
                </div>
              </div>

              {/* RIGHT: WEBRTC */}
              <div
                className="p-5 flex flex-col justify-between space-y-4"
                style={{ borderColor: "var(--border)" }}
              >
                <div className="space-y-4">
                  <div
                    className="flex items-center justify-between border-b-2 pb-2.5"
                    style={{ borderColor: "var(--border)" }}
                  >
                    <h3 className="gv-font-pixel text-2xl font-bold">
                      #meetings — P2P WebRTC
                    </h3>
                    <span
                      className="gv-font-mono text-xs font-bold"
                      style={{ color: "var(--matcha-accent)" }}
                    >
                      LIVE
                    </span>
                  </div>

                  <div className="grid grid-cols-3 gap-3 text-center gv-font-mono text-xs">
                    {ROOM_PEERS.map((peer, idx) => {
                      if (pinned && idx > activeRoom) return null;
                      return (
                        <motion.div
                          key={peer.name}
                          initial={reduce ? false : { opacity: 0, y: 12 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={
                            reduce ? { duration: 0 } : { duration: 0.45, ease: EASE }
                          }
                          className="p-3 border-2 space-y-1"
                          style={{
                            borderColor: "var(--border)",
                            backgroundColor: "var(--surface-alt)",
                          }}
                        >
                          <div className="font-bold">{peer.name}</div>
                          <div className="opacity-80">{peer.status}</div>
                        </motion.div>
                      );
                    })}
                  </div>

                  <div className="flex flex-wrap gap-2 pt-1">
                    {CALL_CAPABILITIES.map((cap) => {
                      const lit = litCapabilities.has(cap);
                      return (
                        <span
                          key={cap}
                          className="px-2.5 py-1 border-2 gv-font-mono text-xs font-bold transition-colors"
                          style={{
                            borderColor: "var(--border)",
                            backgroundColor: lit
                              ? "var(--accent)"
                              : "var(--surface-alt)",
                            color: lit ? "var(--accent-fg)" : "var(--fg-muted)",
                          }}
                        >
                          {cap}
                        </span>
                      );
                    })}
                  </div>
                </div>
              </div>
            </RevealBlock>
          </div>
        </section>

        {/* ============================================================
    4. GITV CLI  (pinned by GSAP: 100vh of scroll per step)
============================================================ */}
        <section
          id="cli"
          ref={cliSectionRef}
          data-stage={pinned ? "" : undefined}
          className={`sec-sakura-dark gv-section px-6 ${
            pinned ? "h-screen overflow-hidden flex flex-col justify-center" : "py-20"
          }`}
        >
          <DotLayer />

          <div
            className={`max-w-6xl mx-auto w-full ${
              pinned ? "gv-stage-inner" : "space-y-5"
            }`}
          >
            <SectionHeader title="Eleven commands. Zero keys." highlight="Zero keys">
              Clone, commit, push and restore without leaving the terminal.
            </SectionHeader>

            {pinned && (
              <StageProgressStrip progress={cliProgress} count={CLI_STEPS.length} />
            )}

            <div className="grid lg:grid-cols-12 gap-5 items-start">
              {/* LEFT: CUMULATIVE STAGES */}
              <div className="lg:col-span-7">
                <CumulativeStageList
                  items={CLI_STEPS}
                  activeIndex={activeCli}
                  pinned={pinned}
                  reduce={reduce}
                  getKey={(step) => step.title}
                  itemClassName="gv-box"
                  getItemStyle={(isOpen) => ({
                    backgroundColor: isOpen ? "var(--surface)" : "var(--surface-alt)",
                  })}
                  renderHeader={(step, isOpen) => (
                    <div className="flex items-center justify-between px-4 py-1.5">
                      <h3 className="gv-font-pixel text-lg font-bold leading-tight">
                        {step.title}
                      </h3>
                      {!isOpen && <Tick active color="var(--accent)" />}
                    </div>
                  )}
                  renderBody={(step) => (
                    <div
                      className="px-4 pb-2.5 pt-1 space-y-1.5 border-t-2"
                      style={{ borderColor: "var(--border)" }}
                    >
                      <p
                        className="text-xs sm:text-sm leading-snug"
                        style={{ color: "var(--fg-muted)" }}
                      >
                        {step.description}
                      </p>
                      <ul
                        className="divide-y-2 border-t-2"
                        style={{ borderColor: "var(--border)" }}
                      >
                        {step.commands.map((c) => (
                          <li
                            key={c.cmd}
                            className="flex items-center justify-between gap-4 py-1.5 gv-font-mono text-xs"
                            style={{ borderColor: "var(--border)" }}
                          >
                            <span
                              className="font-bold shrink-0"
                              style={{ color: "var(--accent)" }}
                            >
                              {c.cmd}
                            </span>
                            <span
                              className="text-right"
                              style={{ color: "var(--fg-muted)" }}
                            >
                              {c.desc}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                />
              </div>

              {/* RIGHT: TERMINAL + FOOTER */}
              <div className="lg:col-span-5 flex flex-col gap-3">
                <div
                  className="gv-box p-3"
                  style={{ backgroundColor: "var(--surface)" }}
                >
                  <div
                    className="gv-font-mono text-xs sm:text-sm leading-relaxed px-4 py-3 border-2 overflow-y-auto"
                    style={{
                      backgroundColor: "#0a0607",
                      borderColor: "var(--border)",
                      maxHeight: pinned ? "52vh" : "none",
                    }}
                  >
                    {CLI_STEPS[activeCli].terminal.map((line, i) => (
                      <div
                        key={`${activeCli}-${i}`}
                        className="break-all"
                        style={{ color: line.startsWith("$") ? "#e8935a" : "#8fd694" }}
                      >
                        {line}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ============================================================
            5. ROLES MATRIX
        ============================================================ */}
        <section id="roles" className="sec-roles-light gv-section pt-24 pb-32 px-6">
          <DotLayer />

          <div className="max-w-6xl mx-auto space-y-10">
            <SectionHeader title="Three roles. No guesswork." highlight="No guesswork">
              Viewer, Collaborator and Owner each get exactly the access they need.
            </SectionHeader>

            <div className="overflow-x-auto">
              <table className="gv-matrix text-sm sm:text-base">
                <thead>
                  <tr>
                    <th className="w-1/2">Capability</th>
                    <th className="text-center">Viewer</th>
                    <th className="text-center">Collaborator</th>
                    <th className="text-center">Owner</th>
                  </tr>
                </thead>

                <tbody>
                  {ROLE_MATRIX.map((row, i) => {
                    const d = 0.1 + (i % 4) * 0.05;
                    return (
                      <motion.tr
                        key={row.feature}
                        initial={{ opacity: 0, x: -20 }}
                        whileInView={{ opacity: 1, x: 0 }}
                        viewport={{ once: true, amount: "some" }}
                        transition={{ duration: 0.4, delay: d * 0.5, ease: EASE }}
                      >
                        <td className="font-medium">{row.feature}</td>
                        <td className="text-center">
                          <Tick
                            active={row.viewer}
                            color="var(--rainy-accent)"
                            delay={d}
                          />
                        </td>
                        <td className="text-center">
                          <Tick
                            active={row.collab}
                            color="var(--matcha-accent)"
                            delay={d + 0.08}
                          />
                        </td>
                        <td className="text-center">
                          <Tick
                            active={row.owner}
                            color="var(--sunset-accent)"
                            delay={d + 0.16}
                          />
                        </td>
                      </motion.tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        {/* ============================================================
            6. FOOTER
        ============================================================ */}
        <footer className="sec-arch-dark gv-section pt-16 pb-32 px-6">
          <DotLayer />

          <div className="max-w-6xl mx-auto space-y-10">
            <RevealBlock className="gv-box p-6 sm:p-8 grid grid-cols-1 md:grid-cols-3 gap-8 items-start">
              {/* LEFT: BRAND */}
              <div className="space-y-3">
                <div className="inline-flex items-center gap-3">
                  <GitVerseLogo
                    showName={false}
                    iconClassName="w-7 h-7 sm:w-8 sm:h-8"
                  />
                  <span className="gv-font-pixel text-2xl font-bold tracking-tight">
                    GitVerse
                  </span>
                </div>
                <p
                  className="text-sm leading-relaxed max-w-xs"
                  style={{ color: "var(--fg-muted)" }}
                >
                  GitVerse is a full-stack version control platform with a custom gitv
                  CLI and repository-scoped collaboration. Each repository has
                  persistent chat channels and live video meetings next to its files,
                  commits and issues, so a team can ship and discuss in one place.{" "}
                </p>
              </div>

              {/* MIDDLE: ANCHOR LINKS */}
              <nav
                aria-label="Footer"
                className="flex flex-col gap-2.5 gv-font-mono text-sm font-bold"
              >
                <a href="#snapshots" className="gv-footer-link w-fit">
                  Snapshots
                </a>
                <a href="#rooms" className="gv-footer-link w-fit">
                  Chat &amp; calls
                </a>
                <a href="#cli" className="gv-footer-link w-fit">
                  gitv CLI
                </a>
                <a href="#roles" className="gv-footer-link w-fit">
                  Roles
                </a>
              </nav>

              {/* RIGHT: CTA + HELP */}
              <div className="flex flex-col items-start md:items-end gap-4">
                <a href={APP_HREF} className="gv-btn gv-btn-accent px-6 py-2.5 text-sm">
                  Launch App
                </a>
                <code className="text-xs">gitv --help</code>
              </div>
            </RevealBlock>

            <RevealBlock delay={0.08}>
              <div
                className="flex flex-wrap items-center justify-between gap-4 pt-4 border-t-2 gv-font-mono text-xs"
                style={{ borderColor: "var(--border)", color: "var(--fg-muted)" }}
              >
                <span>© {new Date().getFullYear()} GitVerse</span>
                <a href="#top" className="gv-footer-link font-bold">
                  <span>Back to top</span>
                  <ArrowUpIcon className="w-4 h-4" aria-hidden="true" />
                </a>
              </div>
            </RevealBlock>
          </div>
        </footer>
      </div>
    </MotionConfig>
  );
}
