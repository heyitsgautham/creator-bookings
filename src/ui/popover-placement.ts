export type Side = "top" | "bottom";
type Align = "start" | "end";
export type Placement = `${Side}-${Align}`;

const PARTS: Record<Placement, { side: Side; align: Align }> = {
  "bottom-start": { side: "bottom", align: "start" },
  "bottom-end": { side: "bottom", align: "end" },
  "top-start": { side: "top", align: "start" },
  "top-end": { side: "top", align: "end" },
};

type Box = { top: number; bottom: number; left: number; right: number };
type Size = { width: number; height: number };

/**
 * Where a fixed panel goes, in px from the window's edges. A side panel sets `top` (below the trigger) or
 * `bottom` (above it); an aligned edge sets `left` (start) or `right` (end). The unused fields are null.
 */
export type PanelPosition = {
  side: Side;
  top: number | null;
  bottom: number | null;
  left: number | null;
  right: number | null;
  /** Set only when the panel fits on neither side, so it scrolls inside this height. */
  maxHeight: number | null;
};

type PlacePanelInput = {
  anchor: Box;
  /** The panel's full size, or 0 by 0 before it has rendered. */
  panel: Size;
  viewport: Size;
  placement: Placement;
  /** Gap between the trigger and the panel on the asked-for side, which a frame may draw wide. */
  offset: number;
  /** Gap on the other side, after a flip; a wide drawn gap would leave the panel looking detached there. */
  flippedOffset: number;
  /** Space the panel keeps from every window edge. */
  margin: number;
};

const other = (side: Side): Side => (side === "bottom" ? "top" : "bottom");

/**
 * Places a panel next to its trigger. It takes the asked-for side when the panel fits there, flips to the other
 * side when only that one fits, and otherwise takes the roomier side capped to its height. It also slides the
 * panel along the trigger's edge so it stays inside the window's side margins.
 */
export function placePanel({ anchor, panel, viewport, placement, offset, flippedOffset, margin }: PlacePanelInput): PanelPosition {
  const { side: asked, align } = PARTS[placement];
  const gap = (side: Side) => (side === asked ? offset : flippedOffset);
  const room = (side: Side) => (side === "bottom" ? viewport.height - anchor.bottom : anchor.top) - gap(side) - margin;
  const fitsOn = (side: Side) => panel.height === 0 || panel.height <= room(side);

  const flipped = other(asked);
  const side = fitsOn(asked) ? asked : fitsOn(flipped) || room(flipped) > room(asked) ? flipped : asked;

  const furthest = viewport.width - margin - panel.width;
  const edge = (fromEdge: number) => Math.max(margin, Math.min(fromEdge, furthest));

  return {
    side,
    top: side === "bottom" ? anchor.bottom + gap(side) : null,
    bottom: side === "top" ? viewport.height - anchor.top + gap(side) : null,
    left: align === "start" ? edge(anchor.left) : null,
    right: align === "end" ? edge(viewport.width - anchor.right) : null,
    maxHeight: fitsOn(side) ? null : Math.max(0, room(side)),
  };
}
