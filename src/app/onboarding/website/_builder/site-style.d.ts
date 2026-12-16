import "react";

declare module "react" {
  interface CSSProperties {
    /** The website preview's accent colour, set from the creator's chosen look. */
    "--site-accent"?: string;
  }
}
