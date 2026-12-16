"use client";

import { useId, useState } from "react";
import { Button } from "@/ui/button";
import { Modal } from "@/ui/modal";
import type { LeaveTarget } from "./use-leave-guard";

export type EditorTab = "availability" | "pricing";

/** Why the page is asking: the creator tried to leave (C41) or to switch tabs (C42) with unsaved changes. */
export type UnsavedPrompt = { reason: "leave"; target: LeaveTarget } | { reason: "switch-tab"; to: EditorTab };

const TAB_NAME: Record<EditorTab, string> = { availability: "Availability", pricing: "Pricing" };

function copyFor(prompt: UnsavedPrompt, subject: EditorTab, changes: string) {
  const title = subject === "availability" ? "Save changes to availability?" : "Save changes to your prices?";
  if (prompt.reason === "leave") {
    return {
      title,
      body: `You changed ${changes}. If you leave now, these changes won’t be saved.`,
      save: "Save and leave",
      stay: "Keep editing",
    };
  }
  return {
    title,
    body: `You changed ${changes}. Save them before you switch to ${TAB_NAME[prompt.to]}, or they’ll be lost.`,
    save: subject === "availability" ? "Save availability" : "Save prices",
    stay: `Stay on ${TAB_NAME[subject]}`,
  };
}

type UnsavedChangesModalProps = {
  prompt: UnsavedPrompt | null;
  /** The tab whose changes are unsaved. */
  subject: EditorTab;
  /** "your weekly hours", from the editor's change summary. */
  changes: string;
  saving: boolean;
  onDiscard: () => void;
  onSave: () => void;
  onStay: () => void;
};

/** C41 and C42: discard, save and go on, or stay. Escape and a click outside also stay. */
export function UnsavedChangesModal({ prompt, subject, changes, saving, onDiscard, onSave, onStay }: UnsavedChangesModalProps) {
  const titleId = useId();
  const bodyId = useId();
  // Keeps the last prompt's words on screen while the dialog fades out.
  const [shown, setShown] = useState(prompt);
  if (prompt !== null && prompt !== shown) setShown(prompt);
  const copy = shown ? copyFor(shown, subject, changes) : null;

  return (
    <Modal open={prompt !== null} onClose={onStay} labelledBy={titleId} describedBy={bodyId} width={440} padding={24}>
      {copy ? (
        <div className="flex flex-col gap-3.5">
          <h2 id={titleId} className="text-18 font-semibold text-ink">
            {copy.title}
          </h2>
          <p id={bodyId} className="text-14 leading-[21px] text-ink-muted">
            {copy.body}
          </p>
          <div className="flex gap-2.5">
            <Button variant="secondary" className="flex-1" onClick={onDiscard} disabled={saving}>
              Discard
            </Button>
            <Button className="flex-1" onClick={onSave} loading={saving}>
              {saving ? "Saving…" : copy.save}
            </Button>
          </div>
          <button
            type="button"
            onClick={onStay}
            className="self-center rounded-md px-2 text-13 font-semibold text-ink-soft transition-colors duration-150 hover:text-ink"
          >
            {copy.stay}
          </button>
        </div>
      ) : null}
    </Modal>
  );
}
