import { Paper } from "@mui/material";

export default function Surface({ children, sx = {}, ...props }) {
  return (
    <Paper
      variant="outlined"
      sx={{ bgcolor: "background.paper", borderColor: "divider", ...sx }}
      {...props}
    >
      {children}
    </Paper>
  );
}
