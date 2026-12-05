import { lazy, Suspense } from "react";
import { Navigate, useParams, useRoutes } from "react-router-dom";

// Pages
const Dashboard = lazy(() => import("./components/dashboard/Dashboard"));
const Profile = lazy(() => import("./components/user/Profile"));
const EditProfile = lazy(() => import("./components/user/EditProfile"));
const LogIn = lazy(() => import("./components/auth/LogIn"));
const SignUp = lazy(() => import("./components/auth/SignUp"));
const RepositoryDetails = lazy(() => import("./components/repo/RepositoryDetails"));
const StarredRepos = lazy(() => import("./components/repo/StarredRepos"));
const CreateRepository = lazy(() => import("./components/repo/CreateRepository"));
const NotFound = lazy(() => import("./components/common/NotFound"));
const Forbidden = lazy(() => import("./components/common/Forbidden"));
import RequireAuth from "./components/common/RequireAuth";
const Landing = lazy(() => import("./components/landing/ImmersiveLanding"));
const VideoMeet = lazy(() => import("./features/meeting/VideoMeet"));
const PublicProfile = lazy(() => import("./components/user/PublicProfile"));
const IssueDetail = lazy(() => import("./components/issue/IssueDetail"));
import LoadingState from "./components/common/LoadingState";
// Auth Context
import { useAuth } from "./authContext";

const LegacyRepositoryRoute = () => {
  const { repoId, tab } = useParams();
  return <Navigate to={`/repositories/${repoId}/${tab}`} replace />;
};

const ProjectRoutes = () => {
  const { currUser, loading } = useAuth();
  const isLoggedIn = Boolean(localStorage.getItem("token")); // use the key authContext.jsx stores the JWT under

  const routes = useRoutes([
    {
      path: "/",
      element: isLoggedIn ? <Navigate to="/dashboard" replace /> : <Landing />,
    },

    // ─── Dashboard with section sub-routes ────────────────────────────────────
    // All share the same Dashboard component; the :section param drives
    // which panel is active and keeps the URL honest (not stuck at /dashboard).
    {
      path: "/dashboard",
      element: (
        <RequireAuth>
          <Dashboard />
        </RequireAuth>
      ),
    },
    {
      path: "/dashboard/:section",
      element: (
        <RequireAuth>
          <Dashboard />
        </RequireAuth>
      ),
    },
    // Legacy repo-tab URLs now resolve to the canonical repository route.
    {
      path: "/dashboard/:repoId/:tab",
      element: (
        <RequireAuth>
          <LegacyRepositoryRoute />
        </RequireAuth>
      ),
    },
    // Legacy channel links lack repo context; return to Studio's repository selector.
    {
      path: "/dashboard/:section/channels/:channelId",
      element: (
        <RequireAuth>
          <Navigate to="/dashboard/studio" replace />
        </RequireAuth>
      ),
    },

    // ─── Auth ─────────────────────────────────────────────────────────────────
    {
      path: "/auth",
      element: currUser ? <Navigate to="/" replace /> : <LogIn />,
    },
    {
      path: "/signup",
      element: currUser ? <Navigate to="/" replace /> : <SignUp />,
    },

    // ─── Repository ───────────────────────────────────────────────────────────
    {
      path: "/create-new-repo",
      element: (
        <RequireAuth>
          <CreateRepository />
        </RequireAuth>
      ),
    },
    {
      path: "/repositories/:repoId",
      element: (
        <RequireAuth>
          <RepositoryDetails />
        </RequireAuth>
      ),
    },
    // Repository with active tab deep-link (e.g. /repositories/:repoId/chat)
    {
      path: "/repositories/:repoId/:tab",
      element: (
        <RequireAuth>
          <RepositoryDetails />
        </RequireAuth>
      ),
    },
    {
      path: "/repositories/:repoId/issues/:issueId",
      element: (
        <RequireAuth>
          <IssueDetail />
        </RequireAuth>
      ),
    },

    // ─── User / Profile ───────────────────────────────────────────────────────
    {
      path: "/profile",
      element: (
        <RequireAuth>
          <Profile />
        </RequireAuth>
      ),
    },
    {
      path: "/users/:userId",
      element: (
        <RequireAuth>
          <PublicProfile />
        </RequireAuth>
      ),
    },
    {
      path: "/edit-profile",
      element: (
        <RequireAuth>
          <EditProfile />
        </RequireAuth>
      ),
    },
    {
      path: "/starredRepo",
      element: (
        <RequireAuth>
          <StarredRepos />
        </RequireAuth>
      ),
    },

    // ─── Meetings (Video) ─────────────────────────────────────────────────────
    {
      path: "/meet/:url",
      element: (
        <RequireAuth>
          <VideoMeet />
        </RequireAuth>
      ),
    },

    // ─── Misc ─────────────────────────────────────────────────────────────────
    {
      path: "/forbidden",
      element: <Forbidden />,
    },
    {
      path: "*",
      element: <NotFound />,
    },
  ]);

  if (loading) {
    return <div role="status">Loading GitVerse...</div>;
  }

  return (
    <Suspense fallback={<LoadingState message="Loading GitVerse..." />}>
      {routes}
    </Suspense>
  );
};

export default ProjectRoutes;
