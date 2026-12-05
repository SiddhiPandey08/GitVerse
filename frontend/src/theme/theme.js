import { createTheme, alpha } from "@mui/material/styles";

/**
 * ============================================================================
 * KOMOREBI 4 ATMOSPHERES × DAY & NIGHT DESIGN TOKENS
 * ============================================================================
 */
export const KOMOREBI_PALETTES = {
  sakura: {
    light: {
      background: "#faf6f0",
      sidebar: "#f2ece3",
      surface: "#ffffff",
      border: "#dfd6c9",
      pixelBorder: "#4a403c",
      text: "#2b2623",
      muted: "#574e49",
      accent: "#d9778a",
      accentFg: "#ffffff",
      success: "#5e8b7e",
      warning: "#c9863c",
      danger: "#c44d56",
    },
    dark: {
      background: "#161522",
      sidebar: "#1b1a29",
      surface: "#1f1e2e",
      border: "#312f47",
      pixelBorder: "#5d587d",
      text: "#f3efea",
      muted: "#c5bec9",
      accent: "#f29cb0",
      accentFg: "#161522",
      success: "#7fb8a6",
      warning: "#ebae63",
      danger: "#f0757e",
    },
  },
  matcha: {
    light: {
      background: "#f5f6f0",
      sidebar: "#ebede4",
      surface: "#fcfdf9",
      border: "#d4d9c8",
      pixelBorder: "#344536",
      text: "#222923",
      muted: "#485449",
      accent: "#4a7c59",
      accentFg: "#ffffff",
      success: "#c88a36",
      warning: "#b86c39",
      danger: "#bd4b44",
    },
    dark: {
      background: "#141a16",
      sidebar: "#18201b",
      surface: "#1c241f",
      border: "#2d3b32",
      pixelBorder: "#4f6958",
      text: "#edf2ec",
      muted: "#b9c7ba",
      accent: "#7bc490",
      accentFg: "#141a16",
      success: "#e5a952",
      warning: "#e59a63",
      danger: "#e8746d",
    },
  },
  rainy: {
    light: {
      background: "#f2f5f8",
      sidebar: "#e6ecf2",
      surface: "#fafcff",
      border: "#ccd6e2",
      pixelBorder: "#314459",
      text: "#1e2631",
      muted: "#43556b",
      accent: "#547294",
      accentFg: "#ffffff",
      success: "#49877a",
      warning: "#c9923b",
      danger: "#bf525e",
    },
    dark: {
      background: "#121721",
      sidebar: "#161c28",
      surface: "#1a212e",
      border: "#2a354a",
      pixelBorder: "#4c6082",
      text: "#ebf0f7",
      muted: "#b6c3d6",
      accent: "#7ea6d6",
      accentFg: "#121721",
      success: "#6ec4b2",
      warning: "#e8b054",
      danger: "#eb7885",
    },
  },
  sunset: {
    light: {
      background: "#fbf4ee",
      sidebar: "#f2e7de",
      surface: "#fffcfa",
      border: "#decfc3",
      pixelBorder: "#4a3530",
      text: "#2b211e",
      muted: "#5c4640",
      accent: "#c86d51",
      accentFg: "#ffffff",
      success: "#6d597a",
      warning: "#c97f36",
      danger: "#b54343",
    },
    dark: {
      background: "#1a141e",
      sidebar: "#1f1824",
      surface: "#241c29",
      border: "#382c40",
      pixelBorder: "#665173",
      text: "#f7efea",
      muted: "#cbbbc4",
      accent: "#eb8a6c",
      accentFg: "#1a141e",
      success: "#a58db5",
      warning: "#eba357",
      danger: "#eb7373",
    },
  },
};

export const designTokens = KOMOREBI_PALETTES.sakura.light;

/**
 * Creates a dynamic Material UI theme matching the user's chosen
 * Komorebi atmosphere ('sakura' | 'matcha' | 'rainy' | 'sunset')
 * and color mode ('light' | 'dark').
 */
export function getKomorebiMuiTheme(atmosphere = "sakura", mode = "light") {
  const paletteSet = KOMOREBI_PALETTES[atmosphere] || KOMOREBI_PALETTES.sakura;
  const tokens = paletteSet[mode] || paletteSet.light;
  const pixelShadow =
    mode === "dark"
      ? "2px 2px 0px rgba(7, 6, 14, 0.5)"
      : "2px 2px 0px rgba(74, 64, 60, 0.16)";

  return createTheme({
    palette: {
      mode,
      primary: { main: tokens.accent, contrastText: tokens.accentFg },
      secondary: { main: tokens.success, contrastText: tokens.accentFg },
      success: { main: tokens.success, contrastText: tokens.accentFg },
      warning: { main: tokens.warning, contrastText: tokens.accentFg },
      error: { main: tokens.danger, contrastText: tokens.accentFg },
      background: {
        default: tokens.background,
        paper: tokens.surface,
      },
      text: {
        primary: tokens.text,
        secondary: tokens.muted,
      },
      divider: tokens.border,
    },
    typography: {
      fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, sans-serif",
      h1: { fontFamily: "'Pixelify Sans', sans-serif", fontWeight: 700 },
      h2: { fontFamily: "'Pixelify Sans', sans-serif", fontWeight: 700 },
      h3: { fontFamily: "'Pixelify Sans', sans-serif", fontWeight: 600 },
      button: { textTransform: "none", fontWeight: 600 },
    },
    shape: { borderRadius: 3 },
    components: {
      MuiCssBaseline: {
        styleOverrides: {
          body: {
            backgroundColor: tokens.background,
            color: tokens.text,
          },
          "::selection": {
            backgroundColor: tokens.accent,
            color: tokens.accentFg,
          },
        },
      },
      MuiButton: {
        defaultProps: { disableElevation: true },
        styleOverrides: {
          root: {
            borderRadius: 3,
            transition: "all .12s ease",
          },
          contained: {
            border: `1.5px solid ${tokens.pixelBorder}`,
            boxShadow: `2px 2px 0px ${tokens.pixelBorder}`,
            "&:hover": {
              backgroundColor: tokens.accent,
              filter: "brightness(1.06)",
            },
            "&:active": {
              transform: "translate(1.5px, 1.5px)",
              boxShadow: "none",
            },
          },
          outlined: {
            borderWidth: "1.5px",
            borderColor: tokens.border,
            backgroundColor: tokens.surface,
            color: tokens.text,
            boxShadow: pixelShadow,
            "&:hover": {
              borderColor: tokens.pixelBorder,
              backgroundColor: tokens.sidebar,
            },
          },
        },
      },
      MuiPaper: {
        styleOverrides: {
          root: {
            backgroundImage: "none",
            boxShadow: pixelShadow,
          },
          outlined: {
            border: `1.5px solid ${tokens.border}`,
          },
        },
      },
      MuiCard: {
        styleOverrides: {
          root: {
            border: `1.5px solid ${tokens.border}`,
            boxShadow: pixelShadow,
            backgroundImage: "none",
          },
        },
      },
      MuiAppBar: {
        defaultProps: { elevation: 0, color: "inherit" },
        styleOverrides: {
          root: {
            backgroundColor: tokens.surface,
            backgroundImage: "none",
            borderBottom: `1.5px solid ${tokens.border}`,
            boxShadow: "none",
          },
        },
      },
      MuiDialog: {
        styleOverrides: {
          paper: {
            border: `1.5px solid ${tokens.pixelBorder}`,
            boxShadow: `3px 3px 0px ${tokens.pixelBorder}`,
          },
        },
      },
      MuiDivider: {
        styleOverrides: { root: { borderColor: tokens.border } },
      },
      MuiOutlinedInput: {
        styleOverrides: {
          root: {
            backgroundColor: tokens.surface,
            borderRadius: 3,
            "& .MuiOutlinedInput-notchedOutline": {
              borderColor: tokens.border,
              borderWidth: "1.5px",
            },
            "&:hover .MuiOutlinedInput-notchedOutline": {
              borderColor: tokens.accent,
            },
            "&.Mui-focused .MuiOutlinedInput-notchedOutline": {
              borderColor: tokens.accent,
              borderWidth: "1.5px",
            },
          },
        },
      },
      MuiChip: {
        styleOverrides: {
          root: { borderRadius: 3, fontWeight: 600 },
          outlined: { borderWidth: "1.5px", borderColor: tokens.border },
        },
      },
      MuiTabs: {
        styleOverrides: {
          indicator: { height: 2, backgroundColor: tokens.accent },
        },
      },
      MuiTab: {
        styleOverrides: { root: { textTransform: "none", fontWeight: 600 } },
      },
      MuiLink: {
        defaultProps: { underline: "hover" },
        styleOverrides: { root: { color: tokens.accent } },
      },
      MuiSkeleton: {
        styleOverrides: {
          root: { backgroundColor: alpha(tokens.text, 0.08) },
        },
      },
      MuiAlert: {
        styleOverrides: {
          root: { border: `1.5px solid ${tokens.border}`, borderRadius: 3 },
        },
      },
    },
  });
}

const defaultTheme = getKomorebiMuiTheme("sakura", "light");
export default defaultTheme;
