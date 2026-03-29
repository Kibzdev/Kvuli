// File: app/api/upload-auth/route.ts
import config from "@/lib/config"
import { getUploadAuthParams } from "@imagekit/next/server"



export async function GET() {
      
    const { token, expire, signature } = getUploadAuthParams({
       
        publicKey: config.env.imagekit.publicKey as string,
        privateKey: config.env.imagekit.privateKey, 
    })
    
    return Response.json({ token, expire, signature, publicKey: process.env.IMAGEKIT_PUBLIC_KEY })
}