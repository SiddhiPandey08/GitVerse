import MASCOT_LOGO_SRC from "../../assets/logo.png";
export default function GitVerseLogo({
  className = "",
  iconClassName = "w-8 h-8",
  showName = true,
}) {
  return (
    <span className={`inline-flex items-center gap-2 ${className}`}>
      <img
        src={MASCOT_LOGO_SRC}
        alt={showName ? "" : "GitVerse"}
        aria-hidden={showName ? "true" : undefined}
        className={`aspect-square object-contain shrink-0 select-none ${iconClassName}`}
        decoding="async"
      />
      {/* {showName && <span className="font-pixel font-bold">GitVerse</span>} */}
    </span>
  );
}
