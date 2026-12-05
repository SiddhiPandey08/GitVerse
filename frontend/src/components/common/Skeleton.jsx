import { Skeleton as MuiSkeleton, Stack } from "@mui/material";

export default function Skeleton({ rows = 3 }) {
  return (
    <Stack spacing={1.5} aria-label="Loading">
      {Array.from({ length: rows }, (_, index) => (
        <MuiSkeleton key={index} variant="rounded" height={48} />
      ))}
    </Stack>
  );
}
