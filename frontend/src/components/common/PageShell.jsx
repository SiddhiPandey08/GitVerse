import { Box } from "@mui/material";

export default function PageShell({ children, maxWidth = 1440, sx = {} }) {
  return (
    <Box
      component="main"
      sx={{
        minHeight: "100vh",
        width: "100%",
        maxWidth,
        mx: "auto",
        px: { xs: 2, sm: 3, lg: 4 },
        py: { xs: 2, md: 3 },
        bgcolor: "background.default",
        color: "text.primary",
        ...sx,
      }}
    >
      {children}
    </Box>
  );
}
