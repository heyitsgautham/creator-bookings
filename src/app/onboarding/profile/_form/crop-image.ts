import type { Area } from "react-easy-crop";
import { AVATAR_LIMITS } from "@/domain/avatar-file";

function loadImage(source: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("The photo could not be read"));
    image.src = source;
  });
}

function toWebp(canvas: HTMLCanvasElement, quality: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob && blob.type === "image/webp" ? resolve(blob) : reject(new Error("This browser cannot encode WebP"))),
      "image/webp",
      quality,
    );
  });
}

/** Draws the chosen square into a 256 px WebP, stepping the quality down until it fits the 200 KB limit. */
export async function cropToWebp(source: string, area: Area): Promise<Blob> {
  const image = await loadImage(source);
  const canvas = document.createElement("canvas");
  canvas.width = AVATAR_LIMITS.croppedPixels;
  canvas.height = AVATAR_LIMITS.croppedPixels;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Canvas is unavailable");
  context.imageSmoothingQuality = "high";
  context.drawImage(image, area.x, area.y, area.width, area.height, 0, 0, canvas.width, canvas.height);
  for (const quality of [0.9, 0.75, 0.6]) {
    const blob = await toWebp(canvas, quality);
    if (blob.size <= AVATAR_LIMITS.croppedMaxBytes) return blob;
  }
  throw new Error("The cropped photo is over 200 KB");
}

/** The first bytes of a file, enough to tell a PNG from a JPG. */
export async function fileHead(file: File, bytes: number): Promise<Uint8Array> {
  return new Uint8Array(await file.slice(0, bytes).arrayBuffer());
}
