import { useNavigate } from "react-router-dom";
import { Box, Typography, Button } from "@mui/material";

export default function NotFound() {
  const navigate = useNavigate();

  return (
    <Box
      className="komorebi-shell"
      sx={{
        minHeight: "100vh",
        backgroundColor: "var(--bg-canvas)",
        color: "var(--text-primary)",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        p: 3,
        textAlign: "center",
      }}
    >
      <Typography
        variant="h1"
        className="font-pixel"
        sx={{ fontSize: "96px", fontWeight: 700, color: "var(--text-secondary)" }}
      >
        404
      </Typography>
      <Typography variant="h5" sx={{ mb: 2, fontWeight: 600 }}>
        This is not the web page you are looking for.
      </Typography>
      <Typography sx={{ color: "var(--text-muted)", mb: 4, maxWidth: "480px" }}>
        The requested URL was not found on this server. Check your link or head
        back home.
      </Typography>
      <Button
        className="btn-primary"
        variant="contained"
        onClick={() => navigate("/dashboard")}
        sx={{
          backgroundColor: "var(--btn-primary)",
          color: "var(--btn-primary-fg)",
          textTransform: "none",
          fontWeight: 600,
          px: 3,
          "&:hover": { backgroundColor: "var(--btn-primary)" },
        }}
      >
        Go to Dashboard
      </Button>
    </Box>
  );
}
