import { RefObject, useLayoutEffect, useRef } from "react";
import Icon from "./Icon";
import ImagePreview from "./ImagePreview";
import ModelSelector from "./ModelSelector";
import { IMAGE_TYPES } from "../utils/image";
import { ModelProvider, PROVIDER_NAMES } from "../utils/types";

interface Props {
  textareaRef: RefObject<HTMLTextAreaElement>;
  text: string;
  image: File | null;
  imageError: string;
  provider: ModelProvider;
  isStreaming: boolean;
  onTextChange: (text: string) => void;
  onAttach: (file: File) => void;
  onRemoveImage: () => void;
  onProviderChange: (provider: ModelProvider) => void;
  onSend: () => void;
  onStop: () => void;
}

export default function ChatInput(props: Props): JSX.Element {
  const { textareaRef, text, image, imageError, provider, isStreaming } = props;
  const fileRef = useRef<HTMLInputElement>(null);
  const canSend = !isStreaming && (!!text.trim() || !!image);

  // Grow with the text; CSS max-height takes over with a scrollbar.
  useLayoutEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${el.scrollHeight}px`;
  }, [text, textareaRef]);

  const handlePaste = (e: React.ClipboardEvent) => {
    const file = Array.from(e.clipboardData.files).find((f) => f.type.startsWith("image/"));
    if (!file) return;
    e.preventDefault();
    props.onAttach(file);
  };

  return (
    <footer className="composer-dock">
      <form
        className="composer"
        data-provider={provider}
        onSubmit={(e) => {
          e.preventDefault();
          if (canSend) props.onSend();
        }}
      >
        {image && <ImagePreview file={image} onRemove={props.onRemoveImage} />}

        <textarea
          ref={textareaRef}
          rows={1}
          aria-label="Message"
          placeholder={image ? "Ask something about this picture" : `Ask ${PROVIDER_NAMES[provider]} anything`}
          value={text}
          onChange={(e) => props.onTextChange(e.target.value)}
          onPaste={handlePaste}
          onKeyDown={(e) => {
            if (e.key !== "Enter" || e.shiftKey || e.nativeEvent.isComposing) return;
            e.preventDefault();
            if (canSend) props.onSend();
          }}
        />

        <div className="composer-bar">
          <input
            ref={fileRef}
            type="file"
            hidden
            accept={IMAGE_TYPES.join(",")}
            onChange={(e) => {
              const file = e.target.files?.[0];
              e.target.value = ""; // lets the same file be picked again
              if (file) props.onAttach(file);
            }}
          />
          <button type="button" className="attach-btn" onClick={() => fileRef.current?.click()}>
            <Icon name="image" />
            <span>Add picture</span>
          </button>
          <ModelSelector selected={provider} hasImage={!!image} onChange={props.onProviderChange} />
          {isStreaming ? (
            <button type="button" className="send-btn" aria-label="Stop reply" onClick={props.onStop}>
              <Icon name="stop" />
            </button>
          ) : (
            <button type="submit" className="send-btn" aria-label="Send message" disabled={!canSend}>
              <Icon name="send" />
            </button>
          )}
        </div>
      </form>
      {imageError ? (
        <p className="composer-hint is-error" role="alert">{imageError}</p>
      ) : (
        <p className="composer-hint">
          {image
            ? "Only Gemini can see pictures, so it will answer this one."
            : "Each message is answered on its own, so include any details it needs."}
        </p>
      )}
    </footer>
  );
}
