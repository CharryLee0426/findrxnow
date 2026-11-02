import "server-only";

/**
 * The support chat runs on the Claude API with ANTHROPIC_API_KEY. Without the key the widget is not rendered and
 * the endpoint answers 503, so a deployment without it still builds and shows no dead chat button.
 */
export function supportAgentEnabled(): boolean {
  return Boolean(process.env.ANTHROPIC_API_KEY?.trim());
}
