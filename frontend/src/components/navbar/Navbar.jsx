import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Link } from "react-router-dom";
import {
  AppBar,
  Toolbar,
  Box,
  Button,
  IconButton,
  Drawer,
  List,
  ListItemButton,
  ListItemText,
  Typography,
  TextField,
  useMediaQuery,
} from "@mui/material";
import { MenuIcon } from "../common/icons";
import { useTheme } from "@mui/material/styles";
import { getAllUsers } from "../../api/users";
import { getAllRepositories } from "../../api/repositories";
import UserMenu from "../common/UserMenu";
import GitVerseLogo from "../shared/GitVerseLogo";
import PixelIcon from "../shared/PixelIcons";

function _inlineAvatar(username, size) {
  const hue = [...String(username || 'x')].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7) % 360;
  return (
    <div style={{ width: size, height: size, borderRadius: '50%', background: `hsl(${hue} 45% 45%)`, color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: Math.max(10, size * 0.42), fontWeight: 700, flexShrink: 0 }}>
      {(username || '?')[0].toUpperCase()}
    </div>
  );
}

export default function Navbar() {
  const theme = useTheme();
  const navigate = useNavigate();
  const isMobile = useMediaQuery(theme.breakpoints.down("md"));

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [users, setUsers] = useState([]);
  const [repositories, setRepositories] = useState([]);

  useEffect(() => {
    Promise.all([getAllUsers(), getAllRepositories()])
      .then(([userResponse, repoResponse]) => {
        setUsers(userResponse.data || []);
        setRepositories(repoResponse.data.repositories || []);
      })
      .catch(() => {
        setUsers([]);
        setRepositories([]);
      });
  }, []);

  const searchResults = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return { users: [], repositories: [] };
    return {
      users: users
        .filter((user) => user.username?.toLowerCase().includes(query))
        .slice(0, 5),
      repositories: repositories
        .filter((repo) => repo.name?.toLowerCase().includes(query))
        .slice(0, 5),
    };
  }, [repositories, search, users]);

  const navLinks = [
    { label: "Dashboard", path: "/" },
    { label: "Repositories", path: "/dashboard" },
    { label: "Starred", path: "/starredRepo" },
  ];

  return (
    <AppBar
      position="sticky"
      elevation={0}
      sx={{
        backgroundColor: "var(--bg-sidebar)",
        borderBottom: "1.5px solid var(--border-hairline)",
        boxShadow: "none",
      }}
    >
      <Toolbar sx={{ gap: 2, minHeight: "64px" }}>
        {/* Mobile Menu Icon */}
        {isMobile && (
          <IconButton
            onClick={() => setDrawerOpen(true)}
            aria-label="Open navigation menu"
            aria-expanded={drawerOpen}
            aria-haspopup="true"
            sx={{ color: "var(--text-primary)" }}
          >
            <MenuIcon />
          </IconButton>
        )}

        {/* Logo */}
        <Box
          component={Link}
          to="/"
          aria-label="GitVerse home"
          sx={{
            display: "flex",
            alignItems: "center",
            gap: 1,
            cursor: "pointer",
            textDecoration: "none",
          }}
        >
          <GitVerseLogo iconClassName="w-8 h-8" showName={false} />
          <Typography
            sx={{
              fontFamily: "var(--font-display)",
              fontWeight: 700,
              fontSize: "18px",
              color: "var(--text-primary)",
              letterSpacing: "-0.5px",
            }}
          >
            GitVerse
          </Typography>
        </Box>

        {/* Desktop Links */}
        {!isMobile && (
          <Box sx={{ display: "flex", gap: 1, ml: 2 }}>
            {navLinks.map((item) => (
              <Button
                key={item.label}
                onClick={() => navigate(item.path)}
                sx={{
                  color: "var(--text-secondary)",
                  textTransform: "none",
                  fontSize: "14px",
                  fontWeight: 500,
                  px: 1.5,
                  "&:hover": {
                    color: "var(--text-primary)",
                    backgroundColor: "var(--bg-subtle)",
                  },
                }}
              >
                {item.label}
              </Button>
            ))}
          </Box>
        )}

        <Box sx={{ position: "relative", width: { xs: 120, sm: 220, md: 280 } }}>
          <TextField
            size="small"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search users or repositories"
            slotProps={{
              htmlInput: { "aria-label": "Search users or repositories" },
            }}
            sx={{
              width: "100%",
              "& .MuiOutlinedInput-root": {
                backgroundColor: "var(--bg-canvas)",
                color: "var(--text-primary)",
                fontSize: "13px",
                "& fieldset": { borderColor: "var(--border-hairline)" },
                "&:hover fieldset": { borderColor: "var(--accent-primary)" },
                "&.Mui-focused fieldset": { borderColor: "var(--accent-primary)" },
              },
              "& .MuiInputBase-input::placeholder": {
                color: "var(--text-muted)",
                opacity: 1,
              },
            }}
          />
          {search &&
          (searchResults.users.length || searchResults.repositories.length) ? (
            <Box
              sx={{
                position: "absolute",
                top: "calc(100% + 6px)",
                left: 0,
                right: 0,
                zIndex: 20,
                bgcolor: "var(--bg-surface)",
                border: "1.5px solid var(--border-hairline)",
                borderRadius: "3px",
                boxShadow: "var(--shadow-pixel-sm)",
                p: 1,
              }}
            >
              {searchResults.users.map((user) => (
                <Button
                  key={user._id}
                  fullWidth
                  onClick={() => {
                    setSearch("");
                    navigate(`/users/${user._id}`);
                  }}
                  sx={{
                    justifyContent: "flex-start",
                    gap: 1,
                    color: "var(--text-primary)",
                    "&:hover": { backgroundColor: "var(--bg-subtle)" },
                  }}
                >
                  {_inlineAvatar(user.username, 24)}
                  {user.username}
                </Button>
              ))}
              {searchResults.repositories.map((repo) => (
                <Button
                  key={repo._id}
                  fullWidth
                  onClick={() => {
                    setSearch("");
                    navigate(`/repositories/${repo._id}`);
                  }}
                  sx={{
                    justifyContent: "flex-start",
                    color: "var(--text-primary)",
                    "&:hover": { backgroundColor: "var(--bg-subtle)" },
                  }}
                >
                  {repo.name}
                </Button>
              ))}
            </Box>
          ) : null}
        </Box>
        <Box sx={{ flexGrow: 1 }} />

        {/* New Repo Button */}
        {!isMobile && (
          <button
            type="button"
            className="btn-neutral-soft"
            onClick={() => navigate("/create-new-repo")}
          >
            <PixelIcon name="plus" size={14} /> New
          </button>
        )}

        <UserMenu />
      </Toolbar>

      {/* Mobile Drawer */}
      <Drawer
        anchor="left"
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        PaperProps={{
          sx: {
            backgroundColor: "var(--bg-sidebar)",
            width: 240,
            color: "var(--text-primary)",
          },
        }}
      >
        <List sx={{ mt: 2 }}>
          {navLinks.map((item) => (
            <ListItemButton
              key={item.label}
              onClick={() => {
                setDrawerOpen(false);
                navigate(item.path);
              }}
              sx={{
                "&:hover": { backgroundColor: "var(--bg-subtle)" },
              }}
            >
              <ListItemText
                primary={item.label}
                primaryTypographyProps={{
                  color: "var(--text-primary)",
                  fontSize: "14px",
                }}
              />
            </ListItemButton>
          ))}
        </List>
      </Drawer>
    </AppBar>
  );
}
