import {
  ImageKitAbortError,
  ImageKitInvalidRequestError,
  ImageKitServerError,
  ImageKitUploadNetworkError,
  upload,
} from "@imagekit/next";

// Shared ImageKit client upload helper — auth params come from
// /api/auth/imagekit (server-signed, see that route for the private-key
// side). Used anywhere the admin needs to turn a local File into an
// ImageKit CDN URL (case study cover/gallery today; anywhere else that
// grows an <ImageUploader> per INFORMATION ARCHITECTURE.md §4).

export type ImageKitMediaType = "image" | "video";

export interface UploadedAsset {
  url: string;
  name: string;
  mediaType: ImageKitMediaType;
  size?: number;
}

interface UploadAuthParams {
  signature: string;
  expire: number;
  token: string;
  publicKey: string;
}

async function getUploadAuthParams(): Promise<UploadAuthParams> {
  let response: Response;
  try {
    // Relative, not `${config.env.apiEndpoint}/...` — this route
    // (app/api/auth/imagekit) is served by this same Next.js app, so a
    // relative fetch always resolves to whatever origin/port the page
    // actually loaded from. The old absolute-URL version hardcoded
    // NEXT_PUBLIC_API_ENDPOINT=http://localhost:3000, so every upload
    // silently failed the moment `next dev` picked a different port (e.g.
    // 3001, when 3000 was already taken) — same class of bug as the CORS
    // origin fix in apps/api/src/main.ts.
    response = await fetch("/api/auth/imagekit");
  } catch (error) {
    throw new Error("Could not reach the ImageKit auth endpoint.", { cause: error });
  }

  if (!response.ok) {
    throw new Error(`ImageKit auth request failed (${response.status}): ${await response.text()}`);
  }

  return response.json() as Promise<UploadAuthParams>;
}

/** File MIME type is a client-only signal — ImageKit's own upload response
 * only distinguishes "image" vs "non-image", not "video" specifically. */
function mediaTypeOf(file: File): ImageKitMediaType {
  return file.type.startsWith("video/") ? "video" : "image";
}

export interface UploadToImageKitOptions {
  /** ImageKit folder path, e.g. "/case-studies/covers". */
  folder?: string;
  onProgress?: (percent: number) => void;
  signal?: AbortSignal;
}

export async function uploadToImageKit(
  file: File,
  options: UploadToImageKitOptions = {},
): Promise<UploadedAsset> {
  const { signature, expire, token, publicKey } = await getUploadAuthParams();

  try {
    const response = await upload({
      file,
      fileName: file.name,
      folder: options.folder,
      signature,
      expire,
      token,
      publicKey,
      onProgress: options.onProgress
        ? (event) => options.onProgress?.(Math.round((event.loaded / event.total) * 100))
        : undefined,
      abortSignal: options.signal,
    });

    if (!response.url) {
      throw new Error("ImageKit upload succeeded but returned no URL.");
    }

    return {
      url: response.url,
      name: response.name ?? file.name,
      mediaType: mediaTypeOf(file),
      size: response.size,
    };
  } catch (error) {
    throw new Error(describeUploadError(error), { cause: error });
  }
}

function describeUploadError(error: unknown): string {
  if (error instanceof ImageKitAbortError) return "Upload cancelled.";
  if (error instanceof ImageKitInvalidRequestError) return `Invalid upload request: ${error.message}`;
  if (error instanceof ImageKitUploadNetworkError) return `Network error during upload: ${error.message}`;
  if (error instanceof ImageKitServerError) return `ImageKit server error: ${error.message}`;
  return error instanceof Error ? error.message : "Upload failed.";
}
