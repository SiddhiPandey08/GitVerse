import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  Avatar,
  Divider,
  IconButton,
  Menu,
  MenuItem,
  Typography,
} from "@mui/material";
import { useAuth } from "../../authContext";

export default function UserMenu() {
  const navigate = useNavigate();
  const location = useLocation();
  const { currUser, logout } = useAuth();
  const [anchorEl, setAnchorEl] = useState(null);
  const open = Boolean(anchorEl);
  const username =
    currUser?.username || localStorage.getItem("username") || "User";
  const userId = currUser?._id || currUser?.id;

  useEffect(() => {
    setAnchorEl(null);
  }, [location.pathname, location.search, location.hash]);

  const handleSignOut = () => {
    setAnchorEl(null);
    logout();
    navigate("/auth", { replace: true });
  };

  return (
    <>
      <IconButton
        id="user-menu-button"
        onClick={(event) => setAnchorEl(event.currentTarget)}
        aria-label="Open profile menu"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? "user-menu" : undefined}
        sx={{ p: 0.5 }}
      >
        <Avatar
          sx={{
            width: 32,
            height: 32,
            backgroundColor: "var(--bg-surface)",
            border: "1.5px solid var(--border-hairline)",
            fontSize: "14px",
            color: "var(--accent-primary)",
            fontFamily: "var(--font-display)",
            fontWeight: 700,
          }}
        >
          {username[0]?.toUpperCase() || "?"}
        </Avatar>
      </IconButton>
      <Menu
        id="user-menu"
        anchorEl={anchorEl}
        open={open}
        onClose={() => setAnchorEl(null)}
        MenuListProps={{ "aria-labelledby": "user-menu-button", autoFocusItem: open }}
        slotProps={{
          paper: {
            className: "komorebi-panel",
            sx: {
              backgroundColor: "var(--bg-sidebar)",
              border: "1.5px solid var(--border-hairline)",
              boxShadow: "var(--shadow-pixel)",
              color: "var(--text-primary)",
              minWidth: 210,
              mt: 1,
              borderRadius: "3px",
            },
          },
        }}
      >
        <Typography
          sx={{
            px: 2,
            py: 1,
            color: "var(--text-secondary)",
            fontSize: 12,
            fontFamily: "JetBrains Mono, monospace",
          }}
        >
          Signed in as @{username}
        </Typography>
        <Divider sx={{ borderColor: "var(--border-hairline)" }} />
        <MenuItem
          disabled={!userId}
          onClick={() => navigate(`/users/${userId}`)}
        >
          Your profile
        </MenuItem>
        <MenuItem onClick={() => navigate("/dashboard/repositories")}>
          Your repositories
        </MenuItem>
        <MenuItem onClick={() => navigate("/starredRepo")}>Starred</MenuItem>
        <Divider sx={{ borderColor: "var(--border-hairline)" }} />
        <MenuItem
          onClick={handleSignOut}
          sx={{ color: "var(--accent-primary)" }}
        >
          Sign out
        </MenuItem>
      </Menu>
    </>
  );
}
