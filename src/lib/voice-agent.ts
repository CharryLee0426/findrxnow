/** The Duplex Voice Lab web UI (`duplex_voice_agent/server.py`) listens here when it runs on this machine. */
const LOCAL_VOICE_LAB = "http://localhost:7860";

/**
 * Where the homepage's voice agent button points, or null to hide the button.
 *
 * `VOICE_AGENT_URL` (server-only, read when the page renders) wins. Without it, `next dev` links to the local
 * Voice Lab, and production builds show no button, so visitors never get a link to a developer's localhost.
 */
export function voiceAgentUrl(): string | null {
  const configured = process.env.VOICE_AGENT_URL?.trim();
  if (configured) return configured;
  return process.env.NODE_ENV === "development" ? LOCAL_VOICE_LAB : null;
}
