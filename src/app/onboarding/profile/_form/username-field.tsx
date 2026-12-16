"use client";

import { TextField } from "@/ui/text-field";

type UsernameFieldProps = {
  value: string;
  onChange: (value: string) => void;
  error: string | null;
  /** Shown under "This username is already taken.", each one filling the field. */
  suggestions: readonly string[];
  onBlur: () => void;
};

/** The 3f username field: lowercase as typed, with suggestion chips under a taken name. */
export function UsernameField({ value, onChange, error, suggestions, onBlur }: UsernameFieldProps) {
  return (
    <TextField
      className="w-full"
      label="Username"
      typeface="inter"
      gap={6}
      placeholder="Choose a username"
      autoComplete="username"
      autoCapitalize="none"
      autoCorrect="off"
      spellCheck={false}
      maxLength={30}
      value={value}
      onChange={(event) => onChange(event.target.value)}
      onBlur={onBlur}
      error={error}
      footer={
        suggestions.length === 0 ? null : (
          <div className="flex flex-wrap items-start gap-2 font-inter text-12 leading-[14.5px]">
            <span className="text-ink-hint">Try:</span>
            {suggestions.map((suggestion) => (
              <button
                key={suggestion}
                type="button"
                onClick={() => onChange(suggestion)}
                aria-label={`Use ${suggestion}`}
                className="rounded-full bg-surface-chip px-2.5 py-1 text-ink-field transition-colors duration-150 hover:bg-line active:bg-line-strong"
              >
                {suggestion}
              </button>
            ))}
          </div>
        )
      }
    />
  );
}
