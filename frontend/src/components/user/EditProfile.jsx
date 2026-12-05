import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { getUserProfile, updateUserProfile } from "../../api/users";
import Navbar from "../navbar/Navbar";
import {
  Box,
  Typography,
  TextField,
  Button,
  Paper,
  Avatar,
  Divider,
  Alert,
} from "@mui/material";
import { useAuth } from "../../authContext";
import LoadingState from "../common/LoadingState";

export default function EditProfile() {
  const navigate = useNavigate();
  const { currUser } = useAuth();
  const userId = localStorage.getItem("userId");

  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [bio, setBio] = useState("");
  const [location, setLocation] = useState("");
  const [website, setWebsite] = useState("");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState({ type: "", text: "" });

  useEffect(() => {
    const fetchUserData = async () => {
      if (!userId) return;
      try {
        const response = await getUserProfile(userId);
        const data = response.data.user || response.data;
        setUsername(data.username || "");
        setEmail(data.email || "");
        setBio(data.bio || "");
        setLocation(data.location || "");
        setWebsite(data.website || "");
      } catch (err) {
        setMessage({
          type: "error",
          text: err.response?.data?.message || "Could not load profile details.",
        });
        // Fallback to auth context if available
        if (currUser) {
          setUsername(currUser.username || "");
          setEmail(currUser.email || "");
        }
      } finally {
        setLoading(false);
      }
    };

    fetchUserData();
  }, [userId, currUser]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!/^\S+@\S+\.\S+$/.test(email)) {
      setMessage({ type: "error", text: "Enter a valid email address." });
      return;
    }
    if (website && !/^https?:\/\/\S+$/i.test(website)) {
      setMessage({ type: "error", text: "Website must start with http:// or https://." });
      return;
    }
    if (username.length > 50 || bio.length > 280 || location.length > 100 || website.length > 200) {
      setMessage({ type: "error", text: "One or more fields exceed the allowed length." });
      return;
    }
    setSaving(true);
    setMessage({ type: "", text: "" });

    try {
      await updateUserProfile(userId, {
        username,
        email,
        bio,
        location,
        website,
      });

      setMessage({ type: "success", text: "Profile updated successfully!" });
      setTimeout(() => navigate("/profile"), 1200);
    } catch (err) {
      console.error("Error updating profile:", err);
      setMessage({
        type: "error",
        text: err.response?.data?.message || "Failed to update profile.",
      });
    } finally {
      setSaving(false);
    }
  };

  const userInitial = username ? username.charAt(0).toUpperCase() : "U";

  return (
    <Box
      className="komorebi-shell"
      sx={{ minHeight: "100vh", backgroundColor: "var(--bg-canvas)", color: "var(--text-primary)" }}
    >
      <Navbar />

      <Box
        sx={{
          maxWidth: "768px",
          mx: "auto",
          px: { xs: 2, md: 4 },
          py: 5,
        }}
      >
        <Typography variant="h5" sx={{ fontWeight: 600, mb: 1 }}>
          Public profile
        </Typography>
        <Typography sx={{ color: "var(--text-muted)", fontSize: "14px", mb: 3 }}>
          Manage how your details appear to other users on GitVerse.
        </Typography>

        <Divider sx={{ borderColor: "var(--border-hairline)", mb: 4 }} />

        {message.text && (
          <Alert severity={message.type} sx={{ mb: 3 }}>
            {message.text}
          </Alert>
        )}

        {loading ? (
          <LoadingState message="Loading profile details..." />
        ) : (
          <Paper
            className="komorebi-card"
            elevation={0}
            component="form"
            onSubmit={handleSubmit}
            sx={{
              p: 4,
              backgroundColor: "var(--bg-sidebar)",
              border: "1px solid var(--border-hairline)",
              borderRadius: "6px",
            }}
          >
            {/* Avatar Header */}
            <Box sx={{ display: "flex", alignItems: "center", gap: 3, mb: 4 }}>
              <Avatar
                sx={{
                  width: 80,
                  height: 80,
                  backgroundColor: "var(--bg-subtle)",
                  border: "1px solid var(--border-hairline)",
                  fontSize: "32px",
                  fontWeight: 600,
                  color: "var(--text-primary)",
                }}
              >
                {userInitial}
              </Avatar>
              <Box>
                <Typography sx={{ fontWeight: 600, fontSize: "18px" }}>
                  {username || "User"}
                </Typography>
                <Typography sx={{ color: "var(--text-muted)", fontSize: "13px" }}>
                  Your profile picture is generated from your username.
                </Typography>
              </Box>
            </Box>

            {/* Inputs */}
            <TextField
              className="komorebi-input"
              fullWidth
              label="Username"
              variant="outlined"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              sx={{
                mb: 3,
                "& .MuiOutlinedInput-root": {
                  color: "var(--text-primary)",
                  "& fieldset": { borderColor: "var(--border-hairline)" },
                  "&:hover fieldset": { borderColor: "var(--text-muted)" },
                  "&.Mui-focused fieldset": { borderColor: "var(--accent-primary)" },
                },
                "& .MuiInputLabel-root": { color: "var(--text-muted)" },
              }}
            />

            <TextField
              className="komorebi-input"
              fullWidth
              label="Email"
              type="email"
              variant="outlined"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              sx={{
                mb: 3,
                "& .MuiOutlinedInput-root": {
                  color: "var(--text-primary)",
                  "& fieldset": { borderColor: "var(--border-hairline)" },
                  "&:hover fieldset": { borderColor: "var(--text-muted)" },
                  "&.Mui-focused fieldset": { borderColor: "var(--accent-primary)" },
                },
                "& .MuiInputLabel-root": { color: "var(--text-muted)" },
              }}
            />

            <TextField
              className="komorebi-input"
              fullWidth
              multiline
              rows={3}
              label="Bio"
              placeholder="Add a short bio..."
              variant="outlined"
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              sx={{
                mb: 3,
                "& .MuiOutlinedInput-root": {
                  color: "var(--text-primary)",
                  "& fieldset": { borderColor: "var(--border-hairline)" },
                  "&:hover fieldset": { borderColor: "var(--text-muted)" },
                  "&.Mui-focused fieldset": { borderColor: "var(--accent-primary)" },
                },
                "& .MuiInputLabel-root": { color: "var(--text-muted)" },
              }}
            />

            <TextField
              className="komorebi-input"
              fullWidth
              label="Location"
              placeholder="e.g. San Francisco, CA"
              variant="outlined"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              sx={{
                mb: 3,
                "& .MuiOutlinedInput-root": {
                  color: "var(--text-primary)",
                  "& fieldset": { borderColor: "var(--border-hairline)" },
                  "&:hover fieldset": { borderColor: "var(--text-muted)" },
                  "&.Mui-focused fieldset": { borderColor: "var(--accent-primary)" },
                },
                "& .MuiInputLabel-root": { color: "var(--text-muted)" },
              }}
            />

            <TextField
              className="komorebi-input"
              fullWidth
              label="Website"
              placeholder="https://yourportfolio.com"
              variant="outlined"
              value={website}
              onChange={(e) => setWebsite(e.target.value)}
              sx={{
                mb: 4,
                "& .MuiOutlinedInput-root": {
                  color: "var(--text-primary)",
                  "& fieldset": { borderColor: "var(--border-hairline)" },
                  "&:hover fieldset": { borderColor: "var(--text-muted)" },
                  "&.Mui-focused fieldset": { borderColor: "var(--accent-primary)" },
                },
                "& .MuiInputLabel-root": { color: "var(--text-muted)" },
              }}
            />

            {/* Action Buttons */}
            <Box sx={{ display: "flex", gap: 2 }}>
              <Button
                className="btn-primary"
                type="submit"
                variant="contained"
                disabled={saving}
                sx={{
                  backgroundColor: "var(--btn-primary)",
                  color: "var(--btn-primary-fg)",
                  textTransform: "none",
                  fontWeight: 600,
                  px: 3,
                  "&:hover": { backgroundColor: "var(--btn-primary)" },
                }}
              >
                {saving ? "Updating..." : "Update profile"}
              </Button>
              <Button
                className="btn"
                onClick={() => navigate("/profile")}
                sx={{
                  color: "var(--text-muted)",
                  textTransform: "none",
                  "&:hover": { color: "var(--text-primary)" },
                }}
              >
                Cancel
              </Button>
            </Box>
          </Paper>
        )}
      </Box>
    </Box>
  );
}
