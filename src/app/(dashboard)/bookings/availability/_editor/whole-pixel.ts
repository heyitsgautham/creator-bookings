/*
 * Figma sizes a box that hugs its label to a whole pixel, rounding up (a 122.2 px block draws as 123), and what
 * follows it moves with it. Browsers that know calc-size() do the same with this class; others keep the exact
 * width, which is at most a pixel narrower.
 */
export const WHOLE_PIXEL_WIDTH = "[width:calc-size(fit-content,round(up,size,1px))]";
