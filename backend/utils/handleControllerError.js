export function handleControllerError(res, error, context) {
  console.error(`[${context}]`, error);
  if (res.headersSent) return;
  return res.status(500).json({ message: "Internal server error" });
}
