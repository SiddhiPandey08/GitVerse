import { useCallback, useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Box, Button, Chip, Stack, Typography } from "@mui/material";
import { getRepositoriesByOwner } from "../../api/repositories";
import { getUserProfile } from "../../api/users";
import Navbar from "../navbar/Navbar";
import EmptyState from "../common/EmptyState";
import ErrorState from "../common/ErrorState";
import LoadingState from "../common/LoadingState";
import HeatMapProfile from "./HeatMap";

export default function PublicProfile() {
  const { userId } = useParams();
  const navigate = useNavigate();
  const currentUserId = localStorage.getItem("userId");
  const [user, setUser] = useState(null);
  const [repositories, setRepositories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadProfile = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [profileResponse, repositoriesResponse] = await Promise.all([
        getUserProfile(userId),
        getRepositoriesByOwner(userId),
      ]);
      setUser(profileResponse.data.user || profileResponse.data);
      setRepositories(repositoriesResponse.data.repositories || []);
    } catch (err) {
      setError(err.response?.data?.message || "Could not load this profile.");
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    if (String(userId) === String(currentUserId)) {
      navigate("/profile", { replace: true });
      return;
    }
    loadProfile();
  }, [currentUserId, loadProfile, navigate, userId]);

  return (
    <>
      <Navbar />
      {loading ? (
        <LoadingState message="Loading profile..." />
      ) : error ? (
        <Box sx={{ maxWidth: 760, mx: "auto", p: 3 }}>
          <ErrorState message={error} onRetry={loadProfile} />
        </Box>
      ) : (
        <Box sx={{ maxWidth: 1100, mx: "auto", p: { xs: 2, md: 4 } }}>
          <Stack direction={{ xs: "column", md: "row" }} spacing={4}>
            <Stack spacing={1.5} sx={{ minWidth: { md: 250 } }}>
              {(() => { const hue = [...String(user?.username||'x')].reduce((h,c)=>(h*31+c.charCodeAt(0))>>>0,7)%360; return <div style={{width:160,height:160,borderRadius:'50%',background:`hsl(${hue} 45% 45%)`,color:'#fff',display:'flex',alignItems:'center',justifyContent:'center',fontSize:68,fontWeight:700,flexShrink:0}}>{(user?.username||'?')[0].toUpperCase()}</div>; })()}
              <Typography variant="h4">{user?.username}</Typography>
              {user?.bio ? <Typography color="text.secondary">{user.bio}</Typography> : null}
              {user?.createdAt ? (
                <Typography color="text.secondary">
                  Joined {new Date(user.createdAt).toLocaleDateString()}
                </Typography>
              ) : null}
              <Chip label={`${repositories.length} repositories`} sx={{ width: "fit-content" }} />
            </Stack>
            <Stack spacing={3} sx={{ flex: 1, minWidth: 0 }}>
              <Box>
                <Typography variant="h6" sx={{ mb: 1 }}>Repositories</Typography>
                {repositories.length === 0 ? (
                  <EmptyState message="No visible public repositories." username={user?.username} />
                ) : (
                  <Stack spacing={1}>
                    {repositories.map((repository) => (
                      <Button
                        key={repository._id}
                        variant="outlined"
                        sx={{ justifyContent: "space-between", textTransform: "none" }}
                        onClick={() => navigate(`/repositories/${repository._id}`)}
                      >
                        <span>{repository.name}</span>
                        <span>{repository.visibility ? "Public" : "Private"}</span>
                      </Button>
                    ))}
                  </Stack>
                )}
              </Box>
              <Box>
                <Typography variant="h6" sx={{ mb: 1 }}>Activity</Typography>
                <HeatMapProfile userId={userId} />
              </Box>
            </Stack>
          </Stack>
        </Box>
      )}
    </>
  );
}
