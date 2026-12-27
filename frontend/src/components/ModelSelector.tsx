import { ModelProvider, PROVIDER_NAMES } from "../utils/types";

interface Props {
  selected: ModelProvider;
  hasImage: boolean;
  onChange: (provider: ModelProvider) => void;
}

const PROVIDERS: ModelProvider[] = ["gemini", "groq"];

export default function ModelSelector({ selected, hasImage, onChange }: Props): JSX.Element {
  return (
    <fieldset className="model-switch">
      <legend className="sr-only">Model</legend>
      {PROVIDERS.map((provider) => (
        <label key={provider} data-provider={provider}>
          <input
            type="radio"
            name="provider"
            value={provider}
            checked={selected === provider}
            disabled={hasImage && provider === "groq"}
            onChange={() => onChange(provider)}
          />
          <span>{PROVIDER_NAMES[provider]}</span>
        </label>
      ))}
    </fieldset>
  );
}
