import * as React from "react";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import FormControl from "@mui/material/FormControl";
import TextField from "@mui/material/TextField";
import { alpha, useTheme } from "@mui/material/styles";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../authContext";
import { login } from "../../api/users";
import AuthMarqueeLayout from "./AuthMarqueeLayout";

export default function SignIn() {
  const theme = useTheme();
  const navigate = useNavigate();
  const { setCurrUser } = useAuth();
  const isDark = theme.palette.mode === "dark";

  const sunsetColor = isDark ? "#eb8a6c" : "#c86d51";
  const greenColor = isDark ? "#7bc490" : "#4a7c59";

  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [loading, setLoading] = React.useState(false);
  const [submitError, setSubmitError] = React.useState("");

  const [emailError, setEmailError] = React.useState(false);
  const [emailErrorMessage, setEmailErrorMessage] = React.useState("");
  const [passwordError, setPasswordError] = React.useState(false);
  const [passwordErrorMessage, setPasswordErrorMessage] = React.useState("");

  const validateInputs = () => {
    let isValid = true;

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setEmailError(true);
      setEmailErrorMessage("Enter a valid email address.");
      isValid = false;
    } else {
      setEmailError(false);
      setEmailErrorMessage("");
    }

    if (password.length < 8) {
      setPasswordError(true);
      setPasswordErrorMessage("Password must be at least 8 characters.");
      isValid = false;
    } else {
      setPasswordError(false);
      setPasswordErrorMessage("");
    }

    return isValid;
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    try {
      setLoading(true);
      setSubmitError("");
      const res = await login({
        email: email,
        password: password,
      });
      localStorage.setItem("token", res.data.token);
      localStorage.setItem("userId", res.data.userId);
      localStorage.setItem("username", res.data.username || "");

      setCurrUser({
        _id: res.data.userId,
        id: res.data.userId,
        username: res.data.username || "",
      });

      setLoading(false);
      navigate("/dashboard", { replace: true });
    } catch (error) {
      console.error(error);
      setSubmitError(
        error.response?.data?.message || "Login failed. Check your credentials."
      );
      setLoading(false);
    }
  };

  const onSubmit = (e) => {
    e.preventDefault();
    if (validateInputs()) handleLogin(e);
  };

  const inputSx = {
    "& .MuiOutlinedInput-root": {
      fontFamily: "monospace",
      fontSize: "0.9rem",
      "&:hover .MuiOutlinedInput-notchedOutline": {
        borderColor: greenColor,
      },
      "&.Mui-focused .MuiOutlinedInput-notchedOutline": {
        borderColor: greenColor,
      },
    },
    "& .MuiInputLabel-root.Mui-focused": {
      color: greenColor,
    },
  };

  return (
    <AuthMarqueeLayout mode="signin" title="Welcome back">
      <Box
        component="form"
        onSubmit={onSubmit}
        noValidate
        sx={{ display: "flex", flexDirection: "column", gap: 2.25 }}
      >
        {submitError && (
          <Box
            sx={{
              p: 1.5,
              fontFamily: "monospace",
              fontSize: "0.8rem",
              borderRadius: "3px",
              border: `1.5px solid ${theme.palette.error.main}`,
              backgroundColor: alpha(theme.palette.error.main, 0.12),
              color: theme.palette.error.main,
            }}
          >
            {submitError}
          </Box>
        )}

        <FormControl fullWidth>
          <TextField
            label="Email"
            error={emailError}
            helperText={emailErrorMessage}
            id="email"
            type="email"
            name="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            fullWidth
            variant="outlined"
            sx={inputSx}
          />
        </FormControl>

        <FormControl fullWidth>
          <TextField
            label="Password"
            error={passwordError}
            helperText={passwordErrorMessage}
            name="password"
            type="password"
            id="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoFocus
            required
            fullWidth
            variant="outlined"
            sx={inputSx}
          />
        </FormControl>

        <Button
          fullWidth
          variant="contained"
          type="submit"
          disabled={loading}
          sx={{
            mt: 0.75,
            py: 1.35,
            fontFamily: "monospace",
            fontSize: "0.9rem",
            fontWeight: 700,
            backgroundColor: sunsetColor,
            color: "#ffffff",
            boxShadow: "none",
            "&:hover": {
              backgroundColor: isDark ? "#d9785b" : "#b55d42",
              boxShadow: "none",
            },
          }}
        >
          {loading ? "Logging you in..." : "Sign in"}
        </Button>
      </Box>
    </AuthMarqueeLayout>
  );
}