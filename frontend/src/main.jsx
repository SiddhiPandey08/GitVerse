import { createRoot } from "react-dom/client";
import "@fontsource/pixelify-sans/500.css";
import "@fontsource/pixelify-sans/600.css";
import "@fontsource/pixelify-sans/700.css";
import "@fontsource/jetbrains-mono/400.css";
import "@fontsource/jetbrains-mono/500.css";
import "@fontsource/jetbrains-mono/600.css";
import "@fontsource/jetbrains-mono/700.css";
import "./index.css";
import "./styles/theme.css";
import { useState, useEffect } from "react";
import { ThemeProvider, CssBaseline } from "@mui/material";
import { getKomorebiMuiTheme } from "./theme/theme";
import { AuthProvider } from "./authContext.jsx";
import ProjectRoutes from "./Routes.jsx";
import { BrowserRouter } from "react-router-dom";
import { ToastProvider } from "./features/meeting/ToastContext.jsx";

document.documentElement.setAttribute(
  "data-theme",
  localStorage.getItem("komorebi_theme") || "sakura",
);
document.documentElement.setAttribute(
  "data-mode",
  localStorage.getItem("komorebi_mode") || "light",
);

function KomorebiThemeProvider({ children }) {
  const [atmosphere, setAtmosphere] = useState(
    () => localStorage.getItem("komorebi_theme") || "sakura"
  );
  const [mode, setMode] = useState(
    () => localStorage.getItem("komorebi_mode") || "light"
  );

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", atmosphere);
    document.documentElement.setAttribute("data-mode", mode);
    localStorage.setItem("komorebi_theme", atmosphere);
    localStorage.setItem("komorebi_mode", mode);
  }, [atmosphere, mode]);

  useEffect(() => {
    const handleThemeChange = (e) => {
      if (e.detail?.theme) setAtmosphere(e.detail.theme);
      if (e.detail?.mode) setMode(e.detail.mode);
    };
    window.addEventListener("komorebi-theme-change", handleThemeChange);
    return () => window.removeEventListener("komorebi-theme-change", handleThemeChange);
  }, []);

  const muiTheme = getKomorebiMuiTheme(atmosphere, mode);

  return (
    <ThemeProvider theme={muiTheme}>
      <CssBaseline />
      {children}
    </ThemeProvider>
  );
}

createRoot(document.getElementById("root")).render(
  <KomorebiThemeProvider>
    <ToastProvider>
      <AuthProvider>
        <BrowserRouter>
          <ProjectRoutes />
        </BrowserRouter>
      </AuthProvider>
    </ToastProvider>
  </KomorebiThemeProvider>
);
