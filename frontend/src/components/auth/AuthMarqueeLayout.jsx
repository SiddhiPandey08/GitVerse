import * as React from "react";
import Box from "@mui/material/Box";
import CssBaseline from "@mui/material/CssBaseline";
import Typography from "@mui/material/Typography";
import Stack from "@mui/material/Stack";
import { alpha, keyframes, useTheme } from "@mui/material/styles";
import { useNavigate } from "react-router-dom";

const scrollLeft = keyframes`
  0% { transform: translateX(0%); }
  100% { transform: translateX(-50%); }
`;

const scrollRight = keyframes`
  0% { transform: translateX(-50%); }
  100% { transform: translateX(0%); }
`;

const MARQUEE_ROWS = [
    { words: ["gitverse", "snapshot", "gitverse", "--review"], dir: "left", duration: "30s", tone: "green" },
    { words: ["8f3c91a", "gitverse", "409-safe", "gitverse"], dir: "right", duration: "36s", tone: "sunset" },
    { words: ["gitverse", "diff-tree", "gitverse", "atomic"], dir: "left", duration: "32s", tone: "amber" },
    { words: ["--review", "gitverse", "sign-off", "gitverse"], dir: "right", duration: "38s", tone: "green" },
    { words: ["gitverse", "rollback", "gitverse", "main"], dir: "left", duration: "34s", tone: "sunset" },
];

export default function AuthMarqueeLayout({
    mode = "signin", // "signin" | "signup"
    title,
    children,
}) {
    const theme = useTheme();
    const navigate = useNavigate();
    const isDark = theme.palette.mode === "dark";

    // Flat Komorebi Sunset & Matcha/Sage Green tokens (no blur, no glow)
    const sunsetColor = isDark ? "#eb8a6c" : "#c86d51";
    const amberColor = isDark ? "#ebae63" : "#c9863c";
    const greenColor = isDark ? "#7bc490" : "#4a7c59";

    // Solid deep sage-slate left panel matching the reference contrast
    const leftPanelBg = isDark ? "#18201b" : "#26362e";

    const pixelShadow = isDark
        ? "4px 4px 0px rgba(7, 10, 9, 0.8)"
        : "4px 4px 0px rgba(20, 28, 24, 0.35)";

    const getToneColor = (tone) => {
        if (tone === "green") return isDark ? "#7bc490" : "#8fd1a2";
        if (tone === "amber") return isDark ? "#ebae63" : "#e8b474";
        return isDark ? "#eb8a6c" : "#e8957b";
    };

    return (
        <>
            <CssBaseline enableColorScheme />
            <Box
                sx={{
                    minHeight: "100dvh",
                    display: "grid",
                    gridTemplateColumns: { xs: "1fr", md: "1fr 1fr" },
                    backgroundColor: theme.palette.background.default,
                }}
            >
                {/* ============================================================
            LEFT 50%: FLAT MARQUEE + CENTER BRAND TILE
           ============================================================ */}
                <Box
                    sx={{
                        position: "relative",
                        overflow: "hidden",
                        display: { xs: "none", md: "flex" },
                        alignItems: "center",
                        justifyContent: "center",
                        backgroundColor: leftPanelBg,
                        borderRight: `1.5px solid ${theme.palette.divider}`,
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
                            const repeated = [
                                ...row.words,
                                ...row.words,
                                ...row.words,
                                ...row.words,
                            ];

                            return (
                                <Box
                                    key={rowIdx}
                                    sx={{
                                        display: "flex",
                                        width: "max-content",
                                        animation: `${row.dir === "left" ? scrollLeft : scrollRight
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

                    {/* Center Brand Tile */}
                    <Box
                        sx={{
                            position: "relative",
                            zIndex: 2,
                            backgroundColor: theme.palette.background.paper,
                            border: `2px solid ${theme.palette.divider}`,
                            borderRadius: "6px",
                            boxShadow: pixelShadow,
                            px: 5,
                            py: 4,
                            display: "flex",
                            flexDirection: "column",
                            alignItems: "center",
                            gap: 1.5,
                        }}
                    >
                        <Stack direction="row" spacing={0.75}>
                            {[sunsetColor, amberColor, greenColor].map((c, idx) => (
                                <Box
                                    key={idx}
                                    sx={{
                                        width: 11,
                                        height: 11,
                                        backgroundColor: c,
                                        border: `1px solid ${alpha(theme.palette.text.primary, 0.3)}`,
                                    }}
                                />
                            ))}
                        </Stack>

                        <Typography
                            sx={{
                                fontFamily: "'Pixelify Sans', sans-serif",
                                fontWeight: 700,
                                fontSize: "2.45rem",
                                lineHeight: 1,
                                color: sunsetColor,
                                letterSpacing: "-0.01em",
                                textShadow: "none",
                            }}
                        >
                            gitverse
                        </Typography>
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
                        backgroundColor: theme.palette.background.default,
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
                                color: theme.palette.text.primary,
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
                                    backgroundColor: theme.palette.background.paper,
                                    border: `1.5px solid ${theme.palette.divider}`,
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
                                        backgroundColor:
                                            mode === "signin" ? sunsetColor : "transparent",
                                        color:
                                            mode === "signin"
                                                ? "#ffffff"
                                                : theme.palette.text.secondary,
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
                                        backgroundColor:
                                            mode === "signup" ? sunsetColor : "transparent",
                                        color:
                                            mode === "signup"
                                                ? "#ffffff"
                                                : theme.palette.text.secondary,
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
        </>
    );
}