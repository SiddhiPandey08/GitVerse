import { Button, Stack, Typography } from "@mui/material";
import PixelIcon from "../shared/PixelIcons";

function hashUsername(u = "x") {
  return [...String(u)].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7) % 360;
}

export default function EmptyState({
  message = "Nothing to show yet.",
  actionLabel,
  onAction,
  username = "member",
}) {
  const hue = hashUsername(username);
  return (
    <Stack alignItems="center" spacing={1.5} sx={{ p: 3, textAlign: "center" }}>
      <div className="komorebi-empty-illustration" style={{ "--illustration-hue": hue }}>
        <PixelIcon name="plant" size={30} />
      </div>
      <Typography sx={{ color: "var(--text-secondary)" }}>{message}</Typography>
      {actionLabel && onAction ? (
        <Button className="btn" variant="outlined" onClick={onAction}>
          {actionLabel}
        </Button>
      ) : null}
    </Stack>
  );
}
