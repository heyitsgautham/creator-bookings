"use client";

import { Image as ImageIcon, Warning } from "@phosphor-icons/react";
import { useId, useState } from "react";
import Cropper, { type Area, type Point } from "react-easy-crop";
import { Button } from "@/ui/button";
import { Modal } from "@/ui/modal";
import { uploadAvatar } from "../actions";
import { cropToWebp } from "./crop-image";

type Stage =
  | { kind: "editing" }
  | { kind: "saving" }
  | { kind: "failed"; blob: Blob | null }
  | { kind: "retrying"; blob: Blob | null };

const ZOOM = { min: 1, max: 3, step: 0.01 } as const;
/* The crop ring is 280 px inside the 376 px preview on 3f. */
const RING = { width: 280, height: 280 } as const;

type CropDialogProps = {
  /** An object URL of the checked original, or null while closed. */
  source: string | null;
  onCancel: () => void;
  onSaved: (photo: Blob) => void;
};

/**
 * "Crop your photo" (Crop Photo, After Upload) and "Upload failed". Save Photo draws the ring's square into a
 * 256 px WebP and uploads it; a failed request keeps that WebP so Try Again sends it again.
 */
export function CropDialog({ source, onCancel, onSaved }: CropDialogProps) {
  const titleId = useId();
  const descriptionId = useId();
  return (
    <Modal
      open={source !== null}
      onClose={onCancel}
      labelledBy={titleId}
      describedBy={descriptionId}
      width={440}
      padding={32}
      appearance="photo"
      placement="photo"
    >
      {source === null ? null : (
        <CropBody key={source} source={source} titleId={titleId} descriptionId={descriptionId} onCancel={onCancel} onSaved={onSaved} />
      )}
    </Modal>
  );
}

type CropBodyProps = { source: string; titleId: string; descriptionId: string; onCancel: () => void; onSaved: (photo: Blob) => void };

function CropBody({ source, titleId, descriptionId, onCancel, onSaved }: CropBodyProps) {
  const [crop, setCrop] = useState<Point>({ x: 0, y: 0 });
  const [zoom, setZoom] = useState<number>(ZOOM.min);
  const [area, setArea] = useState<Area | null>(null);
  const [stage, setStage] = useState<Stage>({ kind: "editing" });

  async function upload(blob: Blob) {
    const form = new FormData();
    form.append("avatar", blob, "avatar.webp");
    try {
      const result = await uploadAvatar(form);
      if (result.ok) return onSaved(blob);
    } catch {
      // A dropped connection rejects the action call; the failed stage below covers it.
    }
    setStage({ kind: "failed", blob });
  }

  async function save() {
    if (area === null) return;
    setStage({ kind: "saving" });
    let blob: Blob;
    try {
      blob = await cropToWebp(source, area);
    } catch {
      setStage({ kind: "failed", blob: null });
      return;
    }
    await upload(blob);
  }

  async function retry(blob: Blob | null) {
    setStage({ kind: "retrying", blob });
    if (blob === null) return save();
    await upload(blob);
  }

  const failed = stage.kind === "failed" || stage.kind === "retrying";

  return (
    <div className="flex flex-col items-center gap-5">
      {/* Figma rounds these text boxes to whole pixels (27, then 16 a line), which puts the preview where it draws it. */}
      <h2 id={titleId} className="h-[27px] font-inter text-[22px] leading-[26.6px] font-bold text-ink-soft">
        {failed ? "Upload failed" : "Crop your photo"}
      </h2>
      <p id={descriptionId} className="w-full text-center font-inter text-13 leading-4 text-ink-muted">
        {failed ? "Check your connection and try again." : "For best results, use a PNG or JPG image at least 300 × 300px."}
      </p>

      {failed ? (
        // The Figma puts the circle 140 px down the 376 px square, a little above centre; padding in % of the width keeps it there.
        <div className="grid aspect-square w-full content-start justify-center justify-items-center gap-3.5 rounded-xl bg-surface-stone pt-[37.234%]">
          <span className="grid size-14 place-items-center rounded-full bg-white text-ink-soft">
            <Warning size={28} aria-hidden />
          </span>
          <span className="font-inter text-14 leading-[16.9px] font-medium text-ink-soft">Upload failed</span>
        </div>
      ) : (
        <>
          <div className="relative aspect-square w-full overflow-hidden rounded-xl bg-ink">
            <Cropper
              image={source}
              crop={crop}
              zoom={zoom}
              minZoom={ZOOM.min}
              maxZoom={ZOOM.max}
              aspect={1}
              cropShape="round"
              cropSize={RING}
              objectFit="cover"
              showGrid={false}
              onCropChange={setCrop}
              onZoomChange={setZoom}
              onCropComplete={(_, pixels) => setArea(pixels)}
              // The Figma dims the whole photo by 30% and marks the crop with a 2 px white ring.
              style={{
                mediaStyle: { filter: "brightness(0.7)" },
                cropAreaStyle: { border: "2px solid #ffffff", boxShadow: "none", color: "transparent" },
              }}
              mediaProps={{ alt: "Your photo" }}
            />
          </div>
          <div className="flex h-5 w-full items-center gap-3.5 text-ink-soft">
            <ImageIcon size={16} aria-hidden />
            <input
              type="range"
              aria-label="Zoom"
              min={ZOOM.min}
              max={ZOOM.max}
              step={ZOOM.step}
              value={zoom}
              onChange={(event) => setZoom(Number(event.target.value))}
              className={[
                "h-1 min-w-0 flex-1 cursor-pointer appearance-none rounded-full bg-line",
                "[&::-webkit-slider-thumb]:size-[18px] [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-lofi-block [&::-webkit-slider-thumb]:shadow-knob [&::-webkit-slider-thumb]:transition-transform [&::-webkit-slider-thumb]:active:scale-110",
                "[&::-moz-range-thumb]:size-[18px] [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-0 [&::-moz-range-thumb]:bg-lofi-block [&::-moz-range-thumb]:shadow-knob",
              ].join(" ")}
            />
            <ImageIcon size={20} aria-hidden />
          </div>
        </>
      )}

      <div className="grid w-full grid-cols-[158fr_206fr] items-center gap-3">
        <button
          type="button"
          onClick={onCancel}
          className="h-12 rounded-lg font-inter text-14 leading-[16.9px] font-medium text-ink-muted transition-colors duration-150 hover:bg-surface-cool hover:text-ink-soft"
        >
          Cancel
        </button>
        {failed ? (
          <Button size="lg" typeface="inter" loading={stage.kind === "retrying"} onClick={() => void retry(stage.blob)}>
            Try Again
          </Button>
        ) : (
          <Button size="lg" typeface="inter" loading={stage.kind === "saving"} disabled={area === null} onClick={() => void save()}>
            Save Photo
          </Button>
        )}
      </div>
    </div>
  );
}
