import { Button, Stack, Typography } from "@mui/material";
import { useNavigate } from "react-router-dom";
import PageShell from "./PageShell";

export default function Forbidden() {
  const navigate = useNavigate();
  return (
    <PageShell>
      <Stack alignItems="center" spacing={2} sx={{ pt: 12, textAlign: "center" }}>
        <Typography variant="h1">403</Typography>
        <Typography color="text.secondary">
          You do not have permission to perform this action.
        </Typography>
        <Button variant="outlined" onClick={() => navigate(-1)}>
          Go back
        </Button>
      </Stack>
    </PageShell>
  );
}
