const REQUIRED_PRODUCTION_VARIABLES = [
  "MONGODB_URI",
  "JWT_SECRET",
  "CLIENT_ORIGIN",
  "S3_ENDPOINT",
  "S3_ACCESS_KEY",
  "S3_SECRET_KEY",
  "S3_BUCKET",
];

export function validateEnv(env = process.env) {
  if (env.NODE_ENV !== "production") return;

  const errors = REQUIRED_PRODUCTION_VARIABLES.filter(
    (name) =>
      name !== "CLIENT_ORIGIN" && !env[name]?.trim(),
  );
  const allowedOrigins = env.CLIENT_ORIGIN?.split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);
  if (!allowedOrigins?.length) errors.push("CLIENT_ORIGIN");
  if (env.JWT_SECRET?.trim() && env.JWT_SECRET.trim().length < 32) {
    errors.push("JWT_SECRET (must be at least 32 characters)");
  }

  if (errors.length > 0) {
    throw new Error(
      `Production configuration error. Set valid values for: ${errors.join(", ")}`,
    );
  }
}
