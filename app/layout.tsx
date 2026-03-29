import type { Metadata } from "next";
import "./globals.css";
import localFont from "next/font/local";
import Providers from "./providers";
import { auth } from "@/auth";



const manrope = localFont({
  src: [
    { path: "fonts/manrope/Manrope-Bold.ttf" },
    { path: "fonts/manrope/Manrope-ExtraBold.ttf" },
    { path: "fonts/manrope/Manrope-ExtraLight.ttf" },
    { path: "fonts/manrope/Manrope-Light.ttf" },
    { path: "fonts/manrope/Manrope-Medium.ttf" },
    { path: "fonts/manrope/Manrope-Regular.ttf" },
    { path: "fonts/manrope/Manrope-SemiBold.ttf" },
  ],
  variable: "--font-manrope",
});

const outfit = localFont({
  src: [
    { path: "fonts/outfit/Outfit-Black.ttf" },
    { path: "fonts/outfit/Outfit-Bold.ttf" },
    { path: "fonts/outfit/Outfit-ExtraBold.ttf" },
    { path: "fonts/outfit/Outfit-ExtraLight.ttf" },
    { path: "fonts/outfit/Outfit-Light.ttf" },
    { path: "fonts/outfit/Outfit-Medium.ttf" },
    { path: "fonts/outfit/Outfit-Regular.ttf" },
    { path: "fonts/outfit/Outfit-SemiBold.ttf" },
    { path: "fonts/outfit/Outfit-Thin.ttf" },
  ],
  variable: "--font-outfit",
});

export const metadata: Metadata = {
  title: "Kvuli",
  description: "Software Build Partner, That gets it ! ",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const session = await auth();
  return (
    <html lang="en">
       <body className={`${manrope.variable} ${outfit.variable} antialiased`}>
         <Providers session={session}>
        {children}
         </Providers>
      </body>
     
    </html>
  );
}
