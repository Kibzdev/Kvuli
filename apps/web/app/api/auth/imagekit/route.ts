import config from "@/lib/config";
import { getUploadAuthParams } from "@imagekit/next/server";

// Server-signed upload auth for the ImageKit client SDK — see
// lib/imagekit.ts (uploadToImageKit) for the caller. The private key never
// leaves this route.
export async function GET() {
  const { token, expire, signature } = getUploadAuthParams({
    publicKey: config.env.imagekit.publicKey,
    privateKey: config.env.imagekit.privateKey,
  });

  return Response.json({ token, expire, signature, publicKey: config.env.imagekit.publicKey });
}
