import { Alert, Button, Stack } from "@mui/material";

export default function ErrorState({ message = "Something went wrong.", onRetry, status }) {
  return (
    <Alert
      severity="error"
      action={
        onRetry ? (
          <Button color="inherit" size="small" onClick={onRetry}>
            Retry
          </Button>
        ) : undefined
      }
    >
      <Stack spacing={0.5}>
        {status ? <strong>{status}</strong> : null}
        <span>{message}</span>
      </Stack>
    </Alert>
  );
}
