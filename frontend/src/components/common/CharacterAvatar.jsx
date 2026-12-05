import Avatar from "@mui/material/Avatar";

function hashUsername(username = "member") {
  return [...String(username)].reduce(
    (hash, character) => (hash * 31 + character.charCodeAt(0)) >>> 0,
    7,
  );
}

export default function CharacterAvatar({ username, size = 40, ...props }) {
  const label = String(username || "member").slice(0, 1).toUpperCase();
  const hue = hashUsername(username) % 360;
  return (
    <Avatar
      alt={`${username || "member"} avatar`}
      sx={{
        width: size,
        height: size,
        border: 0,
        bgcolor: `hsl(${hue} 45% 45%)`,
        color: "#fff",
        fontSize: Math.max(12, size * 0.42),
        fontWeight: 700,
      }}
      {...props}
    >
      {label}
    </Avatar>
  );
}
