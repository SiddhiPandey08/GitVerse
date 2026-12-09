import { useEffect, useState } from "react";
import HeatMap from "@uiw/react-heat-map";
import { getUserActivity } from "../../api/activity";

export default function HeatMapProfile({ userId, data }) {
  const [activityData, setActivityData] = useState(() => data || []);
  const [loading, setLoading] = useState(!data);
  const [error, setError] = useState("");

  useEffect(() => {
    if (data) {
      setActivityData(data);
      setLoading(false);
      return;
    }
    if (!userId) return;

    const fetchActivityData = async () => {
      try {
        const response = await getUserActivity(userId);
        setActivityData(response.data.activity || []);
      } catch (error) {
        console.error("Error fetching activity data:", error);
        setError("Couldn't load activity. Please try again.");
      } finally {
        setLoading(false);
      }
    };

    fetchActivityData();
  }, [userId, data]);

  const panelColors = {
    0: "var(--bg-subtle)",
    2: "color-mix(in srgb, var(--gv-surface, var(--bg-surface)) 75%, var(--gv-primary, var(--accent-primary)) 25%)",
    5: "color-mix(in srgb, var(--gv-surface, var(--bg-surface)) 50%, var(--gv-primary, var(--accent-primary)) 50%)",
    10: "color-mix(in srgb, var(--gv-surface, var(--bg-surface)) 25%, var(--gv-primary, var(--accent-primary)) 75%)",
    15: "var(--gv-primary, var(--accent-primary))",
  };
  if (loading) return <p className="empty-state">Loading activity...</p>;
  if (error) return <p className="empty-state">{error}</p>;
  if (activityData.length === 0) return <p className="empty-state">No activity yet.</p>;

  return (
    <div style={{ overflowX: "auto", maxWidth: "100%" }}>
      <HeatMap
        value={activityData}
        startDate={new Date(new Date().setFullYear(new Date().getFullYear() - 1))}
        endDate={new Date()}
        panelColors={panelColors}
        width={990}
        style={{ color: "var(--text-muted)", minWidth: 720 }}
      />
    </div>
  );
}
