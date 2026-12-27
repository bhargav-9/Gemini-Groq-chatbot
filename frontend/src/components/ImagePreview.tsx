import { useEffect, useState } from "react";
import Icon from "./Icon";

interface ImagePreviewProps {
  file: File;
  onRemove: () => void;
}

export default function ImagePreview({ file, onRemove }: ImagePreviewProps): JSX.Element {
  const [url, setUrl] = useState("");

  useEffect(() => {
    const objectUrl = URL.createObjectURL(file);
    setUrl(objectUrl);
    return () => URL.revokeObjectURL(objectUrl);
  }, [file]);

  return (
    <div className="image-preview">
      {url && <img src={url} alt="" />}
      <span className="image-name">{file.name}</span>
      <button type="button" className="icon-btn" aria-label="Remove picture" onClick={onRemove}>
        <Icon name="close" />
      </button>
    </div>
  );
}
