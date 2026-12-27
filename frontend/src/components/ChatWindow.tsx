import { useEffect, useRef, useState } from "react";
import ChatInput from "./ChatInput";
import MessageBubble from "./MessageBubble";
import { addMessage, clearMessages, updateMessage, useMessages } from "../store/chatStore";
import { handleStreamingChat } from "../hooks/useChatStream";
import { SessionExpiredError } from "../utils/api";
import { imageProblem } from "../utils/image";
import { ModelProvider } from "../utils/types";

interface ChatWindowProps {
  onLogout: () => void;
  onSessionExpired: () => void;
}

const STARTERS = [
  "Explain how a transformer model works, in simple terms",
  "Write a Python function that removes duplicates from a list",
  "Give me five project ideas using a webcam"
];

export default function ChatWindow({ onLogout, onSessionExpired }: ChatWindowProps): JSX.Element {
  const messages = useMessages();
  const [text, setText] = useState("");
  const [image, setImage] = useState<File | null>(null);
  const [imageError, setImageError] = useState("");
  const [provider, setProvider] = useState<ModelProvider>("gemini");
  const [isStreaming, setIsStreaming] = useState(false);
  const [isDragging, setIsDragging] = useState(false);

  const threadRef = useRef<HTMLElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const stickToBottom = useRef(true);
  const dragDepth = useRef(0);
  const abortRef = useRef<AbortController | null>(null);

  // Follow the reply as it streams, unless the reader has scrolled up.
  useEffect(() => {
    const el = threadRef.current;
    if (el && stickToBottom.current) el.scrollTop = el.scrollHeight;
  }, [messages]);

  useEffect(() => {
    textareaRef.current?.focus();
    return () => abortRef.current?.abort();
  }, []);

  const attach = (file: File) => {
    const problem = imageProblem(file);
    setImageError(problem ?? "");
    if (problem) return;
    setImage(file);
    setProvider("gemini"); // Groq ignores pictures
    textareaRef.current?.focus();
  };

  const send = async (content: string, file: File | null, target: ModelProvider) => {
    const controller = new AbortController();
    abortRef.current = controller;
    stickToBottom.current = true;
    setIsStreaming(true);

    addMessage({
      role: "user",
      content,
      provider: target,
      imageFile: file ?? undefined,
      imageUrl: file ? URL.createObjectURL(file) : undefined
    });
    const replyId = addMessage({ role: "assistant", content: "", provider: target, status: "streaming" });

    const formData = new FormData();
    const prompt = content || "Describe this picture.";
    formData.append("messages_json", JSON.stringify([{ role: "user", content: prompt }]));
    formData.append("model_provider", target);
    if (file) formData.append("image_files", file);

    try {
      await handleStreamingChat(formData, controller.signal, replyId, !!file);
    } catch (err) {
      if (controller.signal.aborted) updateMessage(replyId, { status: "stopped" });
      else if (err instanceof SessionExpiredError) onSessionExpired();
      else updateMessage(replyId, { status: "error", error: (err as Error).message });
    } finally {
      // A newer request may already own the composer (New chat, then send).
      if (abortRef.current === controller) {
        abortRef.current = null;
        setIsStreaming(false);
      }
    }
  };

  const sendDraft = () => {
    send(text.trim(), image, provider);
    setText("");
    setImage(null);
    setImageError("");
  };

  const stop = () => {
    abortRef.current?.abort();
    textareaRef.current?.focus();
  };

  const startNewChat = () => {
    abortRef.current?.abort();
    clearMessages();
    textareaRef.current?.focus();
  };

  const hasFiles = (e: React.DragEvent) => e.dataTransfer.types.includes("Files");
  const lastQuestion = messages[messages.length - 2];

  return (
    <div
      className="chat"
      onDragEnter={(e) => {
        if (!hasFiles(e)) return;
        dragDepth.current += 1;
        setIsDragging(true);
      }}
      onDragLeave={(e) => {
        if (!hasFiles(e)) return;
        dragDepth.current -= 1;
        if (dragDepth.current <= 0) setIsDragging(false);
      }}
      onDragOver={(e) => hasFiles(e) && e.preventDefault()}
      onDrop={(e) => {
        if (!hasFiles(e)) return;
        e.preventDefault();
        dragDepth.current = 0;
        setIsDragging(false);
        const file = e.dataTransfer.files[0];
        if (file) attach(file);
      }}
    >
      <header className="chat-header">
        <h1>Multimodal ChatBot</h1>
        <div>
          {messages.length > 0 && (
            <button type="button" className="text-btn" onClick={startNewChat}>New chat</button>
          )}
          <button type="button" className="text-btn" onClick={onLogout}>Log out</button>
        </div>
      </header>

      <main
        className="thread"
        ref={threadRef}
        onScroll={(e) => {
          const el = e.currentTarget;
          stickToBottom.current = el.scrollHeight - el.scrollTop - el.clientHeight < 80;
        }}
      >
        {messages.length === 0 ? (
          <div className="empty">
            <h2>Ask a question, or show it a picture</h2>
            <p>Drop a picture anywhere on this page, paste one, or start with one of these.</p>
            <ul>
              {STARTERS.map((starter) => (
                <li key={starter}>
                  <button
                    type="button"
                    onClick={() => {
                      setText(starter);
                      textareaRef.current?.focus();
                    }}
                  >
                    {starter}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        ) : (
          <div className="thread-column" role="log">
            {messages.map((message, i) => (
              <MessageBubble
                key={message.id}
                message={message}
                onRetry={
                  i === messages.length - 1 && message.role === "assistant" && !isStreaming
                    ? () => send(
                        lastQuestion.content,
                        lastQuestion.imageFile ?? null,
                        lastQuestion.imageFile ? "gemini" : provider
                      )
                    : undefined
                }
              />
            ))}
          </div>
        )}
      </main>

      <ChatInput
        textareaRef={textareaRef}
        text={text}
        image={image}
        imageError={imageError}
        provider={provider}
        isStreaming={isStreaming}
        onTextChange={setText}
        onAttach={attach}
        onRemoveImage={() => setImage(null)}
        onProviderChange={setProvider}
        onSend={sendDraft}
        onStop={stop}
      />

      {isDragging && <div className="drop-overlay">Drop the picture to add it</div>}
    </div>
  );
}
