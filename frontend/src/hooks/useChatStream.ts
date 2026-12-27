import { streamChatCompletion } from "../utils/api";
import { updateMessage } from "../store/chatStore";
import { ModelProvider, PROVIDER_NAMES } from "../utils/types";

/** Streams one reply into the assistant message `replyId`. */
export async function handleStreamingChat(
  formData: FormData,
  abortSignal: AbortSignal,
  replyId: number,
  hasImage: boolean
): Promise<void> {
  const stream = await streamChatCompletion(formData, abortSignal);
  const reader = stream.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let assistantText = "";
  let failed = false;

  function processEvent(eventText: string) {
    const data = eventText.replace(/^data:\s?/, "").trim();
    if (!data || data === "[DONE]") return;

    let payload: { type?: string; content?: string };
    try {
      payload = JSON.parse(data);
    } catch {
      return;
    }

    if (payload.type === "chunk") {
      assistantText += String(payload.content ?? "");
      updateMessage(replyId, { content: assistantText });
    } else if (payload.type === "info") {
      const match = /switching to (gemini|groq)/i.exec(payload.content ?? "");
      if (!match) {
        updateMessage(replyId, { notice: payload.content });
        return;
      }
      const next = match[1].toLowerCase() as ModelProvider;
      const previous: ModelProvider = next === "groq" ? "gemini" : "groq";
      // The backend restarts the answer from scratch on the other model.
      assistantText = "";
      updateMessage(replyId, {
        content: "",
        provider: next,
        notice:
          `${PROVIDER_NAMES[previous]} didn't respond, so ${PROVIDER_NAMES[next]} took over.` +
          (hasImage && next === "groq" ? " Groq can't see your picture." : "")
      });
    } else if (payload.type === "error") {
      failed = true;
      updateMessage(replyId, {
        status: "error",
        notice: undefined,
        error: "Neither Gemini nor Groq could answer. Try again in a moment, or check the API keys in backend/.env.",
        errorDetail: payload.content
      });
    }
  }

  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });

    let boundary;
    while ((boundary = buffer.indexOf("\n\n")) !== -1) {
      processEvent(buffer.slice(0, boundary));
      buffer = buffer.slice(boundary + 2);
    }
  }

  if (failed) return;
  if (assistantText) updateMessage(replyId, { status: "done" });
  else updateMessage(replyId, { status: "error", error: "The reply came back empty. Try again." });
}
