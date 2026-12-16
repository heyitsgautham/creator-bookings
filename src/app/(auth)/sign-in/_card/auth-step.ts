import type { Email, IndianPhone } from "@/domain/contact";

/** The sign-in card's steps, one per Figma frame family. Each carries only what that step shows. */
export type AuthStep =
  | { kind: "start"; method: "email" | "phone" } // 3a, 3a via phone
  | { kind: "password"; email: Email } // 3b, existing account
  | { kind: "create"; email: Email } // 3c, new account
  | { kind: "reset-request"; email: Email } // 3b recovery 1
  | { kind: "reset-sent"; email: Email } // 3b recovery 2
  | { kind: "otp"; phone: IndianPhone; resendAt: Date }; // 3e

export const START_WITH_EMAIL: AuthStep = { kind: "start", method: "email" };

/** Where a creator lands once signed in: Bookings, or profile completion for a new account. */
export type SignedInHome = "/bookings" | "/onboarding/profile";
