import { useLocation } from "react-router-dom";
import Navbar from "../navbar/Navbar";
import LoadingState from "./LoadingState";

function routeHasNavbar(pathname) {
  return (
    pathname.startsWith("/dashboard") ||
    pathname.startsWith("/repositories/") ||
    pathname === "/profile" ||
    pathname.startsWith("/users/") ||
    pathname === "/edit-profile" ||
    pathname === "/starredRepo" ||
    pathname === "/create-new-repo"
  );
}

export default function AppLoadingState({ message = "Loading GitVerse..." }) {
  const { pathname } = useLocation();
  const showNavbar = routeHasNavbar(pathname);

  return (
    <div className="komorebi-shell" style={{ minHeight: "100vh" }}>
      {showNavbar && <Navbar />}
      <div
        style={{
          minHeight: showNavbar ? "calc(100vh - 64px)" : "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <LoadingState message={message} />
      </div>
    </div>
  );
}
