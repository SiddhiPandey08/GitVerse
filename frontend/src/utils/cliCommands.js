export function getApiUrl() {
  return String(import.meta.env.VITE_API_URL || "")
    .trim()
    .replace(/\/+$/, "");
}

export function cloneCommand(repoId) {
  const command = `gitv clone ${repoId}`;
  const apiUrl = getApiUrl();
  return apiUrl ? `${command} --api ${apiUrl}` : command;
}

export function initCommands(repoId) {
  const command = `gitv init ${repoId}`;
  const apiUrl = getApiUrl();
  return [
    apiUrl ? `${command} --api ${apiUrl}` : command,
    "gitv login",
    "gitv add <file>",
    'gitv commit "Initial commit"',
    "gitv push",
  ];
}

export const SETUP_NOTE =
  "First time? Run `npm run setup` inside the backend folder to get the gitv command.";

export async function copyToClipboard(text) {
  try {
    await navigator.clipboard.writeText(text);
    return;
  } catch (clipboardError) {
    const textarea = document.createElement("textarea");
    textarea.value = text;
    textarea.setAttribute("readonly", "");
    textarea.style.position = "fixed";
    textarea.style.opacity = "0";
    document.body.appendChild(textarea);
    textarea.select();

    let copied = false;
    try {
      copied = document.execCommand("copy");
    } finally {
      textarea.remove();
    }

    if (!copied) throw clipboardError;
  }
}
