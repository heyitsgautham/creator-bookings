"use client";

import { useCallback, useState } from "react";

/**
 * Open state for a dialog about one thing. The subject outlives closing, so the dialog keeps its content while
 * it animates out, and `session` counts openings so a form inside can start fresh each time.
 */
export function useDialog<Subject>() {
  const [state, setState] = useState<{ open: boolean; subject: Subject | null; session: number }>({
    open: false,
    subject: null,
    session: 0,
  });
  const show = useCallback((subject: Subject) => setState((current) => ({ open: true, subject, session: current.session + 1 })), []);
  const close = useCallback(() => setState((current) => ({ ...current, open: false })), []);
  return { ...state, show, close };
}
