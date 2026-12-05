import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { createRepository } from "../../api/repositories";
import Navbar from "../navbar/Navbar";
import {
  Box,
  Typography,
  TextField,
  Button,
  Radio,
  RadioGroup,
  FormControlLabel,
  FormControl,
  Paper,
  Divider,
} from "@mui/material";
import { LockOutlinedIcon, PublicIcon } from "../common/icons";

export default function CreateRepository() {
  const navigate = useNavigate();
  const userId = localStorage.getItem("userId");

  const [repoName, setRepoName] = useState("");
  const [description, setDescription] = useState("");
  const [visibility, setVisibility] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    const trimmedName = repoName.trim();
    if (!trimmedName) {
      setError("Repository name is required.");
      return;
    }
    if (!/^[a-zA-Z0-9._-]+$/.test(trimmedName)) {
      setError("Use only letters, numbers, dots, hyphens, and underscores.");
      return;
    }
    if (trimmedName.length > 100) {
      setError("Repository name must be 100 characters or fewer.");
      return;
    }
    if (description.length > 300) {
      setError("Description must be 300 characters or fewer.");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const response = await createRepository({
          name: trimmedName,
          description,
          visibility: visibility,
          owner: userId,
      });

      const newRepo = response.data.repository || response.data;
      if (newRepo?._id) {
        navigate(`/repositories/${newRepo._id}`);
      } else {
        navigate("/");
      }
    } catch (err) {
      console.error("Error creating repository:", err);
      setError(err.response?.data?.message || "Failed to create repository.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Box
      className="komorebi-shell"
      sx={{ minHeight: "100vh", backgroundColor: "var(--bg-canvas)", color: "var(--text-primary)" }}
    >
      <Navbar />

      <Box sx={{ maxWidth: "768px", mx: "auto", px: 3, py: 5 }}>
        <Typography variant="h5" sx={{ fontWeight: 600, mb: 1 }}>
          Create a new repository
        </Typography>
        <Typography sx={{ color: "var(--text-muted)", fontSize: "14px", mb: 3 }}>
          A repository contains all project files, including the revision
          history.
        </Typography>

        <Divider sx={{ borderColor: "var(--border-hairline)", mb: 4 }} />

        {error && (
          <Paper
            elevation={0}
            sx={{
              p: 2,
              mb: 3,
              backgroundColor: "var(--btn-danger-soft)",
              border: "1px solid var(--btn-danger)",
              color: "var(--btn-danger)",
              borderRadius: "6px",
              fontSize: "14px",
            }}
          >
            {error}
          </Paper>
        )}

        <Box component="form" onSubmit={handleSubmit}>
          {/* Repository Name */}
          <Box sx={{ mb: 3 }}>
            <Typography sx={{ fontSize: "14px", fontWeight: 600, mb: 1 }}>
              Repository name *
            </Typography>
            <TextField
              className="komorebi-input"
              fullWidth
              required
              placeholder="my-awesome-project"
              value={repoName}
              onChange={(e) => setRepoName(e.target.value)}
              sx={{
                "& .MuiInputBase-root": {
                  backgroundColor: "var(--bg-canvas)",
                  color: "var(--text-primary)",
                  fontSize: "14px",
                  borderRadius: "6px",
                },
                "& .MuiOutlinedInput-notchedOutline": {
                  borderColor: "var(--border-hairline)",
                },
                "&:hover .MuiOutlinedInput-notchedOutline": {
                  borderColor: "var(--text-muted)",
                },
              }}
            />
          </Box>

          {/* Description */}
          <Box sx={{ mb: 4 }}>
            <Typography sx={{ fontSize: "14px", fontWeight: 600, mb: 1 }}>
              Description{" "}
              <span style={{ color: "var(--text-muted)", fontWeight: 400 }}>
                (optional)
              </span>
            </Typography>
            <TextField
              className="komorebi-input"
              fullWidth
              multiline
              rows={3}
              placeholder="Short description about your repository..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              sx={{
                "& .MuiInputBase-root": {
                  backgroundColor: "var(--bg-canvas)",
                  color: "var(--text-primary)",
                  fontSize: "14px",
                  borderRadius: "6px",
                },
                "& .MuiOutlinedInput-notchedOutline": {
                  borderColor: "var(--border-hairline)",
                },
                "&:hover .MuiOutlinedInput-notchedOutline": {
                  borderColor: "var(--text-muted)",
                },
              }}
            />
          </Box>

          <Divider sx={{ borderColor: "var(--border-hairline)", mb: 3 }} />

          {/* Visibility Option */}
          <FormControl component="fieldset" sx={{ width: "100%", mb: 4 }}>
            <RadioGroup
              value={visibility ? "public" : "private"}
              onChange={(e) => setVisibility(e.target.value === "public")}
            >
              <Paper
                className="komorebi-card"
                elevation={0}
                sx={{
                  p: 2,
                  mb: 1.5,
                  backgroundColor: "var(--bg-canvas)",
                  border: "1px solid var(--border-hairline)",
                  borderRadius: "6px",
                  cursor: "pointer",
                }}
              >
                <FormControlLabel
                  value="public"
                  control={
                    <Radio
                      sx={{
                        color: "var(--text-muted)",
                        "&.Mui-checked": { color: "var(--accent-primary)" },
                      }}
                    />
                  }
                  label={
                    <Box sx={{ ml: 1 }}>
                      <Box
                        sx={{ display: "flex", alignItems: "center", gap: 1 }}
                      >
                        <PublicIcon sx={{ fontSize: 18, color: "var(--text-muted)" }} />
                        <Typography sx={{ fontWeight: 600, fontSize: "14px" }}>
                          Public
                        </Typography>
                      </Box>
                      <Typography
                        sx={{ color: "var(--text-muted)", fontSize: "12px", mt: 0.5 }}
                      >
                        Anyone on the internet can see this repository. You
                        choose who can commit.
                      </Typography>
                    </Box>
                  }
                />
              </Paper>

              <Paper
                className="komorebi-card"
                elevation={0}
                sx={{
                  p: 2,
                  backgroundColor: "var(--bg-canvas)",
                  border: "1px solid var(--border-hairline)",
                  borderRadius: "6px",
                  cursor: "pointer",
                }}
              >
                <FormControlLabel
                  value="private"
                  control={
                    <Radio
                      sx={{
                        color: "var(--text-muted)",
                        "&.Mui-checked": { color: "var(--accent-primary)" },
                      }}
                    />
                  }
                  label={
                    <Box sx={{ ml: 1 }}>
                      <Box
                        sx={{ display: "flex", alignItems: "center", gap: 1 }}
                      >
                        <LockOutlinedIcon
                          sx={{ fontSize: 18, color: "var(--accent-warm)" }}
                        />
                        <Typography sx={{ fontWeight: 600, fontSize: "14px" }}>
                          Private
                        </Typography>
                      </Box>
                      <Typography
                        sx={{ color: "var(--text-muted)", fontSize: "12px", mt: 0.5 }}
                      >
                        You choose who can see and commit to this repository.
                      </Typography>
                    </Box>
                  }
                />
              </Paper>
            </RadioGroup>
          </FormControl>

          <Divider sx={{ borderColor: "var(--border-hairline)", mb: 4 }} />

          {/* Submit Action */}
          <Box sx={{ display: "flex", gap: 2 }}>
            <Button
              className="btn-primary"
              type="submit"
              variant="contained"
              disabled={loading || !repoName.trim()}
              sx={{
                backgroundColor: "var(--btn-primary)",
                color: "var(--btn-primary-fg)",
                fontWeight: 600,
                textTransform: "none",
                px: 3,
                py: 1,
                borderRadius: "6px",
                "&:hover": { backgroundColor: "var(--btn-primary)" },
              }}
            >
              {loading ? "Creating repository..." : "Create repository"}
            </Button>
            <Button
              className="btn"
              variant="outlined"
              onClick={() => navigate("/")}
              sx={{
                color: "var(--text-secondary)",
                borderColor: "var(--border-hairline)",
                textTransform: "none",
                px: 3,
                borderRadius: "6px",
                "&:hover": { backgroundColor: "var(--bg-subtle)" },
              }}
            >
              Cancel
            </Button>
          </Box>
        </Box>
      </Box>
    </Box>
  );
}
