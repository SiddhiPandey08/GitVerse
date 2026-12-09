import * as React from "react";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import FormControl from "@mui/material/FormControl";
import TextField from "@mui/material/TextField";
import { alpha, useTheme } from "@mui/material/styles";
import { useAuth } from "../../authContext";
import { signUp } from "../../api/users";
import AuthMarqueeLayout from "./AuthMarqueeLayout";

export default function SignUp() {
  const theme = useTheme();
  const { setCurrUser } = useAuth();
  const isDark = theme.palette.mode === "dark";

  const sunsetColor = isDark ? "#eb8a6c" : "#c86d51";
  const greenColor = isDark ? "#7bc490" : "#4a7c59";

  const [email, setEmail] = React.useState("");
  const [username, setUserName] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [loading, setLoading] = React.useState(false);
  const [submitError, setSubmitError] = React.useState("");

  const [emailError, setEmailError] = React.useState(false);
  const [emailErrorMessage, setEmailErrorMessage] = React.useState("");
  const [passwordError, setPasswordError] = React.useState(false);
  const [passwordErrorMessage, setPasswordErrorMessage] = React.useState("");
  const [nameError, setNameError] = React.useState(false);
  const [nameErrorMessage, setNameErrorMessage] = React.useState("");

  const validateInputs = () => {
    let isValid = true;

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setEmailError(true);
      setEmailErrorMessage("Please enter a valid email address.");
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

    if (!username.trim() || username.trim().length < 1) {
      setNameError(true);
      setNameErrorMessage("Name is required.");
      isValid = false;
    } else {
      setNameError(false);
      setNameErrorMessage("");
    }

    return isValid;
  };

  const handleSignUp = async (e) => {
    e.preventDefault();
    try {
      setLoading(true);
      setSubmitError("");
      const res = await signUp({
        email: email,
        password: password,
        username: username,
      });
      localStorage.setItem("token", res.data.token);
      localStorage.setItem("userId", res.data.userId);
      localStorage.setItem("username", res.data.username || username);
      setCurrUser({
        _id: res.data.userId,
        id: res.data.userId,
        username: res.data.username || username,
      });

      setLoading(false);
      window.location.href = "/dashboard";
    } catch (error) {
      console.error(error);
      setSubmitError(
        error.response?.data?.message || "Sign up failed. Please try again."
      );
      setLoading(false);
    }
  };

  const onSubmit = (e) => {
    e.preventDefault();
    if (validateInputs()) handleSignUp(e);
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
    <AuthMarqueeLayout mode="signup" title="Create an account">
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
            label="Full Name"
            autoComplete="name"
            name="name"
            required
            fullWidth
            id="name"
            value={username}
            onChange={(e) => setUserName(e.target.value)}
            error={nameError}
            helperText={nameErrorMessage}
            sx={inputSx}
          />
        </FormControl>

        <FormControl fullWidth>
          <TextField
            label="Email"
            required
            fullWidth
            id="email"
            name="email"
            autoComplete="email"
            variant="outlined"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            error={emailError}
            helperText={emailErrorMessage}
            sx={inputSx}
          />
        </FormControl>

        <FormControl fullWidth>
          <TextField
            label="Password"
            required
            fullWidth
            name="password"
            type="password"
            id="password"
            autoComplete="new-password"
            variant="outlined"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            error={passwordError}
            helperText={passwordErrorMessage}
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
          {loading ? "Signing you up..." : "Register"}
        </Button>
      </Box>
    </AuthMarqueeLayout>
  );
}