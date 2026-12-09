export const seedDataEnabled =
  !import.meta.env.PROD && import.meta.env.VITE_USE_SEED_DATA === "true";
