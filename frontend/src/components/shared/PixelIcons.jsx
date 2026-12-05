const iconPaths = {
  repository: <><path d="M3 2.5h8l2 2v9H3z" /><path d="M5 5h6M5 8h6M5 11h3" /></>,
  explore: <><path d="m8 1.5 1.4 4.1 4.1 1.4-4.1 1.4L8 12.5l-1.4-4.1-4.1-1.4 4.1-1.4z" /><path d="m12.5 10 .6 1.8 1.8.6-1.8.6-.6 1.8-.6-1.8-1.8-.6 1.8-.6z" /></>,
  commit: <><path d="M1.5 7h3v2h-3zM11.5 7h3v2h-3z" /><circle cx="8" cy="8" r="3" /><path d="M8 5V2M6.5 2h3M8 11v3M6.5 14h3" /></>,
  issue: <><path d="M5 2.5h6l3 3v5l-3 3H5l-3-3v-5z" /><path d="M8 5v3M8 10.5h.01" /></>,
  channel: <><path d="M2 3h12v8H8l-3 2v-2H2z" /><path d="M4.5 6h7M4.5 8.5h5" /></>,
  collaborators: <><circle cx="6" cy="5" r="2" /><circle cx="11.5" cy="6" r="1.5" /><path d="M2.5 13v-1.5a3.5 3.5 0 0 1 7 0V13zM10 10a2.5 2.5 0 0 1 3.5 2.3v.7h-2" /></>,
  calendar: <><rect x="2" y="3.5" width="12" height="10" rx="1" /><path d="M5 2v3M11 2v3M2 6.5h12M5 9h2M9 9h2M5 11.5h2" /></>,
  clock: <><circle cx="8" cy="8" r="6" /><path d="M8 4.5V8l2.5 1.5" /></>,
  search: <><circle cx="6.5" cy="6.5" r="4" /><path d="m9.5 9.5 4 4" /></>,
  cup: <><path d="M3 6h8v5a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3zM11 7h1a2 2 0 0 1 0 4h-1" /><path d="M5 4c-1-1 1-1 0-2M8 4c-1-1 1-1 0-2" /></>,
  plant: <><path d="M7.5 14V8M7.5 10C3 10 2.5 6 2.5 4c3.5 0 5 1.5 5 4M7.5 8c0-4 2.5-5.5 6-5.5 0 3.5-1.5 6-6 6" /><path d="M4 14h7" /></>,
  star: <><path d="m8 1.5 1.8 4 4.2.5-3.1 2.9.8 4.3L8 11.1l-3.7 2.1.8-4.3L2 6l4.2-.5z" /></>,
  external: <><path d="M8 3h5v5M13 3 7 9" /><path d="M12 9v4H3V4h4" /></>,
  list: <><path d="M5 3h9M5 8h9M5 13h9M2 3h.5M2 8h.5M2 13h.5" /></>,
  eye: <><path d="M1.5 8s2.2-4 6.5-4 6.5 4 6.5 4-2.2 4-6.5 4S1.5 8 1.5 8z" /><circle cx="8" cy="8" r="1.5" /></>,
  fork: <><path d="M4 2v3c0 2 2 3 4 3h4M4 14v-3c0-2 2-3 4-3M12 5V3M12 5l-2-2M12 5l2-2M4 2 2 4M4 2l2 2M4 14l-2-2M4 14l2-2" /></>,
  "chevron-down": <><path d="m3 6 5 5 5-5" /></>,
  "chevron-right": <><path d="m6 3 5 5-5 5" /></>,
  close: <><path d="m3 3 10 10M13 3 3 13" /></>,
  plus: <><path d="M8 2v12M2 8h12" /></>,
  cat: <><path d="m3 6 1-3 3 2h2l3-2 1 3v4a5 5 0 0 1-10 0z" /><path d="M5.5 8.5h.01M10.5 8.5h.01M6 11c1.3 1 2.7 1 4 0M8 9.5v1" /></>,
  send: <><path d="m2 2 12 6-12 6 2-5 5-1-5-1z" /><path d="M4 8h5" /></>,
  sun: <><circle cx="8" cy="8" r="3" /><path d="M8 1v2M8 13v2M1 8h2M13 8h2M3 3l1.5 1.5M11.5 11.5 13 13M13 3l-1.5 1.5M4.5 11.5 3 13" /></>,
  moon: <><path d="M12.5 10.5A5.5 5.5 0 0 1 5.5 3.5 6 6 0 1 0 12.5 10.5z" /></>,
  "file-code": <><path d="M3 2h7l3 3v9H3z" /><path d="m6.5 7-2 1.5 2 1.5M9.5 7l2 1.5-2 1.5" /></>,
  "file-text": <><path d="M3 2h7l3 3v9H3z" /><path d="M5 7h6M5 9.5h6M5 12h4" /></>,
  image: <><rect x="2" y="3" width="12" height="10" /><circle cx="5.5" cy="6.5" r="1" /><path d="m3 11 3-3 2 2 2-2 3 3" /></>,
  settings: <><circle cx="8" cy="8" r="2" /><path d="M8 1.5v2M8 12.5v2M1.5 8h2M12.5 8h2M3.4 3.4l1.4 1.4m6.4 6.4 1.4 1.4m0-9.2-1.4 1.4m-6.4 6.4-1.4 1.4" /></>,
  file: <><path d="M3 2h7l3 3v9H3z" /><path d="M10 2v3h3" /></>,
  folder: <><path d="M1.5 4h5l1.5 1.5h6.5v7h-13z" /></>,
  camera: <><path d="M2 5h8l2-2h2v10H2z" /><circle cx="7" cy="8" r="2" /></>,
  sparkle: <><path d="m8 1.5 1.5 5 5 1.5-5 1.5-1.5 5-1.5-5-5-1.5 5-1.5z" /></>,
};

export default function PixelIcon({ name, size = 16, className = "", ...props }) {
  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="square"
      strokeLinejoin="miter"
      shapeRendering="crispEdges"
      aria-hidden="true"
      focusable="false"
      {...props}
    >
      {iconPaths[name] || iconPaths.repository}
    </svg>
  );
}

export function PixelIllustration({ name = "plant", size = 40 }) {
  return <PixelIcon name={name} size={size} className="font-pixel" />;
}
