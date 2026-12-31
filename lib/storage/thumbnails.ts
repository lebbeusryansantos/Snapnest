export const THUMBNAIL_MAX_DIMENSION = 320;
const THUMBNAIL_QUALITY = 0.82;

export interface GeneratedThumbnail {
  blob: Blob;
  mimeType: string;
  width: number;
  height: number;
}

export interface ThumbnailGenerationResult {
  thumbnail: GeneratedThumbnail | null;
  originalWidth?: number;
  originalHeight?: number;
  error?: string;
}

export function calculateThumbnailDimensions(
  originalWidth: number,
  originalHeight: number,
  maxDimension = THUMBNAIL_MAX_DIMENSION
): { width: number; height: number } {
  if (originalWidth <= 0 || originalHeight <= 0) {
    return { width: maxDimension, height: maxDimension };
  }

  const longestSide = Math.max(originalWidth, originalHeight);
  if (longestSide <= maxDimension) {
    return { width: Math.round(originalWidth), height: Math.round(originalHeight) };
  }

  const scale = maxDimension / longestSide;
  return {
    width: Math.max(1, Math.round(originalWidth * scale)),
    height: Math.max(1, Math.round(originalHeight * scale)),
  };
}

async function encodeCanvasToBlob(
  canvas: HTMLCanvasElement
): Promise<{ blob: Blob; mimeType: string }> {
  const tryType = (mimeType: string) =>
    new Promise<Blob | null>((resolve) => {
      try {
        canvas.toBlob((result) => resolve(result), mimeType, THUMBNAIL_QUALITY);
      } catch {
        resolve(null);
      }
    });

  const webpBlob = await tryType("image/webp");
  if (webpBlob && webpBlob.type === "image/webp" && webpBlob.size > 0) {
    return { blob: webpBlob, mimeType: "image/webp" };
  }

  const jpegBlob = await tryType("image/jpeg");
  if (jpegBlob && jpegBlob.size > 0) {
    return { blob: jpegBlob, mimeType: jpegBlob.type || "image/jpeg" };
  }

  throw new Error("Could not encode thumbnail image.");
}

async function encodeOffscreenCanvasToBlob(
  canvas: OffscreenCanvas
): Promise<{ blob: Blob; mimeType: string }> {
  try {
    const webpBlob = await canvas.convertToBlob({
      type: "image/webp",
      quality: THUMBNAIL_QUALITY,
    });
    if (webpBlob && webpBlob.type === "image/webp" && webpBlob.size > 0) {
      return { blob: webpBlob, mimeType: "image/webp" };
    }
  } catch {
    // Fall through to JPEG
  }

  const jpegBlob = await canvas.convertToBlob({
    type: "image/jpeg",
    quality: THUMBNAIL_QUALITY,
  });
  if (jpegBlob && jpegBlob.size > 0) {
    return { blob: jpegBlob, mimeType: jpegBlob.type || "image/jpeg" };
  }

  throw new Error("Could not encode thumbnail image.");
}

function loadImageElement(source: Blob): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(source);
    const img = new Image();

    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(img);
    };

    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error("Could not decode image for thumbnail generation."));
    };

    img.src = objectUrl;
  });
}

async function drawAndEncodeSource(
  source: CanvasImageSource,
  originalWidth: number,
  originalHeight: number
): Promise<GeneratedThumbnail> {
  const { width, height } = calculateThumbnailDimensions(
    originalWidth,
    originalHeight
  );

  if (typeof OffscreenCanvas !== "undefined") {
    const canvas = new OffscreenCanvas(width, height);
    const context = canvas.getContext("2d");
    if (!context) {
      throw new Error("2D canvas context unavailable.");
    }
    context.drawImage(source, 0, 0, width, height);
    const { blob, mimeType } = await encodeOffscreenCanvasToBlob(canvas);
    return { blob, mimeType, width, height };
  }

  if (typeof document !== "undefined") {
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext("2d");
    if (!context) {
      throw new Error("2D canvas context unavailable.");
    }
    context.drawImage(source, 0, 0, width, height);
    const { blob, mimeType } = await encodeCanvasToBlob(canvas);
    return { blob, mimeType, width, height };
  }

  throw new Error("Canvas APIs are unavailable in this environment.");
}

/**
 * Generates a compact aspect-ratio-preserving thumbnail (max 320x320) locally.
 * Never throws: if decoding or encoding fails, returns `thumbnail: null` with a
 * recorded `error` so the caller can still safely persist the original image.
 */
export async function generateThumbnail(
  file: Blob
): Promise<ThumbnailGenerationResult> {
  let bitmap: ImageBitmap | null = null;

  try {
    if (typeof createImageBitmap === "function") {
      bitmap = await createImageBitmap(file);
      const originalWidth = bitmap.width;
      const originalHeight = bitmap.height;
      const thumbnail = await drawAndEncodeSource(
        bitmap,
        originalWidth,
        originalHeight
      );
      return {
        thumbnail,
        originalWidth,
        originalHeight,
      };
    }

    if (typeof Image !== "undefined" && typeof URL !== "undefined") {
      const img = await loadImageElement(file);
      const originalWidth = img.naturalWidth || img.width;
      const originalHeight = img.naturalHeight || img.height;
      const thumbnail = await drawAndEncodeSource(
        img,
        originalWidth,
        originalHeight
      );
      return {
        thumbnail,
        originalWidth,
        originalHeight,
      };
    }

    return {
      thumbnail: null,
      error: "Browser image decoding APIs are unavailable.",
    };
  } catch (error) {
    const message =
      error instanceof Error && error.message
        ? error.message
        : "Thumbnail generation failed.";
    return {
      thumbnail: null,
      error: message,
    };
  } finally {
    if (bitmap) {
      bitmap.close();
    }
  }
}
