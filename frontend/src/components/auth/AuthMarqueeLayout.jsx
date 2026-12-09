import * as React from "react";
import Box from "@mui/material/Box";
import CssBaseline from "@mui/material/CssBaseline";
import Typography from "@mui/material/Typography";
import { alpha, createTheme, keyframes, ThemeProvider } from "@mui/material/styles";
import { useNavigate } from "react-router-dom";
// import GitVerseLogo from "../shared/GitVerseLogo";
import logo from "../../assets/logo.png";

const scrollLeft = keyframes`
  0% { transform: translateX(0%); }
  100% { transform: translateX(-50%); }
`;

const scrollRight = keyframes`
  0% { transform: translateX(-50%); }
  100% { transform: translateX(0%); }
`;

const MARQUEE_ROWS = [
  {
    words: ["gitverse", "snapshot", "gitverse", "--review"],
    dir: "left",
    duration: "30s",
    tone: "green",
  },
  {
    words: ["8f3c91a", "gitverse", "409-safe", "gitverse"],
    dir: "right",
    duration: "36s",
    tone: "sunset",
  },
  {
    words: ["gitverse", "diff-tree", "gitverse", "atomic"],
    dir: "left",
    duration: "32s",
    tone: "amber",
  },
  {
    words: ["--review", "gitverse", "sign-off", "gitverse"],
    dir: "right",
    duration: "38s",
    tone: "green",
  },
  {
    words: ["gitverse", "rollback", "gitverse", "main"],
    dir: "left",
    duration: "34s",
    tone: "sunset",
  },
];

const authLightTheme = createTheme({
  palette: {
    mode: "light",
    background: {
      default: "#faf8f5",
      paper: "#ffffff",
    },
    text: {
      primary: "#1c2420",
      secondary: "#526059",
    },
    divider: "#d8dfd9",
  },
  typography: {
    fontFamily: "'Pixelify Sans', monospace, sans-serif",
    h1: {
      fontFamily: "'Pixelify Sans', sans-serif",
      fontWeight: 700,
    },
  },
});

export default function AuthMarqueeLayout({
  mode = "signin", // "signin" | "signup"
  title,
  children,
}) {
  const navigate = useNavigate();

  // Flat Komorebi Sunset & Matcha/Sage Green light tokens (no blur, no glow)
  const sunsetColor = "#c86d51";
  const amberColor = "#c9863c";
  const greenColor = "#4a7c59";

  // Solid deep sage-slate left panel matching the reference contrast
  const leftPanelBg = "#26362e";
  const pixelShadow = "4px 4px 0px rgba(20, 28, 24, 0.35)";

  const getToneColor = (tone) => {
    if (tone === "green") return "#8fd1a2";
    if (tone === "amber") return "#e8b474";
    return "#e8957b";
  };

  return (
    <ThemeProvider theme={authLightTheme}>
      <CssBaseline enableColorScheme />
      <Box
        sx={{
          minHeight: "100dvh",
          display: "grid",
          gridTemplateColumns: { xs: "1fr", md: "1fr 1fr" },
          backgroundColor: authLightTheme.palette.background.default,
        }}
      >
        {/* ============================================================
            LEFT 50%: FLAT MARQUEE + CENTER GITVERSE LOGO TILE
           ============================================================ */}
        <Box
          sx={{
            position: "relative",
            overflow: "hidden",
            display: { xs: "none", md: "flex" },
            alignItems: "center",
            justifyContent: "center",
            backgroundColor: leftPanelBg,
            borderRight: `1.5px solid ${authLightTheme.palette.divider}`,
            userSelect: "none",
          }}
        >
          {/* Scrolling Marquee Rows (flat text, textShadow explicitly disabled) */}
          <Box
            sx={{
              position: "absolute",
              inset: 0,
              display: "flex",
              flexDirection: "column",
              justifyContent: "space-between",
              py: 5,
              pointerEvents: "none",
            }}
          >
            {MARQUEE_ROWS.map((row, rowIdx) => {
              const toneColor = getToneColor(row.tone);
              const repeated = [...row.words, ...row.words, ...row.words, ...row.words];

              return (
                <Box
                  key={rowIdx}
                  sx={{
                    display: "flex",
                    width: "max-content",
                    animation: `${
                      row.dir === "left" ? scrollLeft : scrollRight
                    } ${row.duration} linear infinite`,
                  }}
                >
                  {repeated.map((word, wIdx) => (
                    <Typography
                      key={wIdx}
                      sx={{
                        fontFamily: "'Pixelify Sans', sans-serif",
                        fontWeight: 700,
                        fontSize: "2.35rem",
                        letterSpacing: "0.03em",
                        mx: 4,
                        textShadow: "none",
                        filter: "none",
                        color:
                          word === "gitverse"
                            ? alpha("#edf2ec", 0.14)
                            : alpha(toneColor, 0.24),
                      }}
                    >
                      {word}
                    </Typography>
                  ))}
                </Box>
              );
            })}
          </Box>

          {/* Center Brand Logo Tile */}
          <Box
            sx={{
              position: "relative",
              zIndex: 2,
              backgroundColor: authLightTheme.palette.background.paper,
              border: `2px solid ${authLightTheme.palette.divider}`,
              borderRadius: "6px",
              boxShadow: pixelShadow,

              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <img src={logo} alt="GitVerse" width="100" height="100" />
          </Box>
        </Box>

        {/* ============================================================
            RIGHT 50%: CLEAN CENTERED AUTH FORM + SEGMENTED SWITCHER
           ============================================================ */}
        <Box
          sx={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            px: { xs: 2.5, sm: 5, lg: 7 },
            py: { xs: 4, sm: 6 },
            backgroundColor: authLightTheme.palette.background.default,
          }}
        >
          <Box sx={{ width: "100%", maxWidth: 400 }}>
            {/* Top Icon Badge */}
            <Box
              sx={{
                width: 44,
                height: 44,
                mx: "auto",
                mb: 2,
                borderRadius: "4px",
                backgroundColor: alpha(amberColor, 0.16),
                border: `1.5px solid ${amberColor}`,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontFamily: "monospace",
                fontWeight: 700,
                fontSize: "1.05rem",
                color: amberColor,
              }}
            >
              {mode === "signin" ? "⌘" : "+"}
            </Box>

            {/* Heading */}
            <Typography
              component="h1"
              variant="h1"
              sx={{
                textAlign: "center",
                fontSize: { xs: "1.9rem", sm: "2.2rem" },
                lineHeight: 1.15,
                mb: 2.5,
                color: authLightTheme.palette.text.primary,
                textShadow: "none",
              }}
            >
              {title}
            </Typography>

            {/* Segmented Pill Switcher (Sign In | Sign Up) */}
            <Box
              sx={{
                display: "flex",
                justifyContent: "center",
                mb: 3.5,
              }}
            >
              <Box
                sx={{
                  display: "inline-flex",
                  p: 0.5,
                  gap: 0.5,
                  borderRadius: "4px",
                  backgroundColor: authLightTheme.palette.background.paper,
                  border: `1.5px solid ${authLightTheme.palette.divider}`,
                }}
              >
                <Box
                  component="button"
                  type="button"
                  onClick={() => navigate("/auth")}
                  sx={{
                    px: 2.25,
                    py: 0.75,
                    border: "none",
                    borderRadius: "3px",
                    cursor: "pointer",
                    fontFamily: "monospace",
                    fontSize: "0.82rem",
                    fontWeight: 700,
                    transition: "background-color 0.15s ease, color 0.15s ease",
                    backgroundColor: mode === "signin" ? sunsetColor : "transparent",
                    color:
                      mode === "signin"
                        ? "#ffffff"
                        : authLightTheme.palette.text.secondary,
                  }}
                >
                  Sign In
                </Box>
                <Box
                  component="button"
                  type="button"
                  onClick={() => navigate("/signup")}
                  sx={{
                    px: 2.25,
                    py: 0.75,
                    border: "none",
                    borderRadius: "3px",
                    cursor: "pointer",
                    fontFamily: "monospace",
                    fontSize: "0.82rem",
                    fontWeight: 700,
                    transition: "background-color 0.15s ease, color 0.15s ease",
                    backgroundColor: mode === "signup" ? sunsetColor : "transparent",
                    color:
                      mode === "signup"
                        ? "#ffffff"
                        : authLightTheme.palette.text.secondary,
                  }}
                >
                  Sign Up
                </Box>
              </Box>
            </Box>

            {/* Form Fields & CTA */}
            {children}
          </Box>
        </Box>
      </Box>
    </ThemeProvider>
  );
}
