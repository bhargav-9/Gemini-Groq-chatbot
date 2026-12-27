import { memo, useMemo, useState } from "react";
import { renderMarkdown } from "../utils/markdown";
import { ChatMessage, PROVIDER_NAMES } from "../utils/types";

interface Props {
  message: ChatMessage;
  /** Present only on the latest reply, once it has finished. */
  onRetry?: () => void;
}

function MessageBubble({ message, onRetry }: Props): JSX.Element {
  const [copyLabel, setCopyLabel] = useState("Copy");
  const isUser = message.role === "user";
  const html = useMemo(
    () => (isUser ? "" : renderMarkdown(message.content)),
    [isUser, message.content]
  );

  if (isUser) {
    return (
      <article className="message-user" aria-label="You">
        {message.imageUrl && <img src={message.imageUrl} alt="Picture you sent" />}
        {message.content && <p>{message.content}</p>}
      </article>
    );
  }

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(message.content);
      setCopyLabel("Copied");
    } catch {
      setCopyLabel("Couldn't copy");
    }
    setTimeout(() => setCopyLabel("Copy"), 1600);
  };

  const name = PROVIDER_NAMES[message.provider];
  const isStreaming = message.status === "streaming";

  return (
    <article className="voice message-reply" data-provider={message.provider} aria-busy={isStreaming}>
      <h2>{name}</h2>
      {message.notice && <p className="reply-notice">{message.notice}</p>}
      {message.content && (
        <div className="markdown-body" dangerouslySetInnerHTML={{ __html: html }} />
      )}
      {isStreaming && !message.content && <p className="thinking">Thinking…</p>}
      {message.status === "stopped" && <p className="reply-notice">You stopped this reply.</p>}
      {message.error && (
        <div className="reply-error" role="alert">
          <p>{message.error}</p>
          {message.errorDetail && (
            <details>
              <summary>Technical details</summary>
              <code>{message.errorDetail}</code>
            </details>
          )}
        </div>
      )}
      {!isStreaming && (message.content || onRetry) && (
        <div className="reply-actions">
          {message.content && <button type="button" className="text-btn" onClick={copy}>{copyLabel}</button>}
          {onRetry && <button type="button" className="text-btn" onClick={onRetry}>Try again</button>}
        </div>
      )}
    </article>
  );
}

export default memo(MessageBubble);
