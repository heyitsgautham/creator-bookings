import { DM_Sans, Figtree, Geist, Inter, Manrope, Urbanist } from "next/font/google";

/* The Figma's faces. Geist carries the product, Inter the profile and field errors, Manrope the sidebar. */
export const geist = Geist({ subsets: ["latin"], variable: "--ff-geist", display: "swap" });
export const inter = Inter({ subsets: ["latin"], variable: "--ff-inter", display: "swap" });
export const manrope = Manrope({ subsets: ["latin"], variable: "--ff-manrope", display: "swap" });

/* The website font picker on 3g. Loaded on demand, never preloaded. */
export const figtree = Figtree({ subsets: ["latin"], variable: "--ff-figtree", display: "swap", preload: false });
export const dmSans = DM_Sans({ subsets: ["latin"], variable: "--ff-dm-sans", display: "swap", preload: false });
export const urbanist = Urbanist({ subsets: ["latin"], variable: "--ff-urbanist", display: "swap", preload: false });

export const fontVariables = [geist, inter, manrope, figtree, dmSans, urbanist].map((font) => font.variable).join(" ");
