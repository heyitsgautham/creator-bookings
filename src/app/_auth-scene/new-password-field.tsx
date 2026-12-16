"use client";

import { useState } from "react";
import { checkPassword } from "@/domain/password";
import { PasswordField } from "@/ui/text-field";

export const WEAK_PASSWORD = "Password must be 8+ characters and include a letter, a number, and a symbol.";

/**
 * A new password and its rule, for 3c and the reset page. The rule turns red once the creator leaves the field
 * or presses Enter with a weak password, and clears the moment it passes.
 */
export function useNewPassword() {
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const strong = checkPassword(password).ok;
  return { password, setPassword, error, setError, strong };
}

type NewPasswordFieldProps = { state: ReturnType<typeof useNewPassword>; placeholder: string };

/** The 3c password field: eye toggle, the rule as a hint below, and the weak-password error in its place. */
export function NewPasswordField({ state, placeholder }: NewPasswordFieldProps) {
  const { password, setPassword, error, setError, strong } = state;
  return (
    <PasswordField
      label="Password"
      labelHidden
      gap={12}
      // The Figma lets this one-line rule run 20 px past the field's edge instead of wrapping.
      className="[&_[role=alert]]:-mr-5"
      placeholder={placeholder}
      autoComplete="new-password"
      autoFocus
      value={password}
      onChange={(event) => {
        const next = event.target.value;
        setPassword(next);
        if (checkPassword(next).ok) setError(null);
      }}
      onBlur={() => {
        if (password !== "" && !strong) setError(WEAK_PASSWORD);
      }}
      onKeyDown={(event) => {
        if (event.key === "Enter" && !strong) setError(WEAK_PASSWORD);
      }}
      error={error}
      footer={
        error === null ? (
          <p className="font-inter text-12 leading-[14.5px] text-ink-subtle">
            Use 8+ characters with a mix of letters, numbers &amp; symbols.
          </p>
        ) : null
      }
    />
  );
}
