"use client";

import { useFormStatus } from "react-dom";
import { Button } from "@/ui/button";

/** Submits the demo-state form and shows it is working until Bookings opens. */
export function ConfirmButton({ children }: { children: string }) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" variant="primary" size="md" loading={pending}>
      {pending ? "Moving…" : children}
    </Button>
  );
}
