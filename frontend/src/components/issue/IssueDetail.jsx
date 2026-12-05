import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { Box, Button, Chip, Stack, Typography } from "@mui/material";
import { getIssueById } from "../../api/issues";
import ErrorState from "../common/ErrorState";
import LoadingState from "../common/LoadingState";
import PageShell from "../common/PageShell";

export default function IssueDetail() {
  const { repoId, issueId } = useParams();
  const navigate = useNavigate();
  const [issue, setIssue] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const response = await getIssueById(issueId);
      setIssue(response.data);
    } catch (err) {
      setError(err.response?.data?.message || "Could not load this issue.");
    } finally {
      setLoading(false);
    }
  }, [issueId]);

  useEffect(() => { load(); }, [load]);
  if (loading) return <LoadingState message="Loading issue..." />;
  if (error) return <PageShell><ErrorState message={error} onRetry={load} /></PageShell>;

  return (
    <PageShell maxWidth={900}>
      <Stack spacing={2}>
        <Button onClick={() => navigate(`/repositories/${repoId}`)} sx={{ alignSelf: "flex-start" }}>
          Back to repository
        </Button>
        <Typography variant="h4">{issue.title}</Typography>
        <Chip label={issue.status} sx={{ alignSelf: "flex-start" }} />
        <Typography sx={{ whiteSpace: "pre-wrap" }}>{issue.description}</Typography>
        <Typography color="text.secondary">
          Opened by{" "}
          {issue.author?._id ? (
            <Link to={`/users/${issue.author._id}`}>{issue.author.username}</Link>
          ) : "Unknown"}
        </Typography>
      </Stack>
    </PageShell>
  );
}
