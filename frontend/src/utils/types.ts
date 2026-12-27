export type ModelProvider = "gemini" | "groq";

export const PROVIDER_NAMES: Record<ModelProvider, string> = {
  gemini: "Gemini",
  groq: "Groq"
};

export type MessageStatus = "streaming" | "done" | "stopped" | "error";

export interface ChatMessage {
  id: number;
  role: "user" | "assistant";
  content: string;
  /** Who was asked, or who actually answered after a fallback. */
  provider: ModelProvider;
  imageFile?: File;
  imageUrl?: string;
  status?: MessageStatus;
  notice?: string;
  error?: string;
  errorDetail?: string;
}
