"use client";
import Image from "next/image";
import { useEffect, useState } from "react";

type Props = {
  coverImage: string | null;
  gallery: string[];
};

export default function WorkCardMedia({ coverImage, gallery }: Props) {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (!gallery.length) return;

    const interval = setInterval(() => {
      setIndex((prev) => (prev + 1) % gallery.length);
    }, 700);

    return () => clearInterval(interval);
  }, [gallery]);

  const src = gallery[index] || coverImage;

  return (
    <div className="relative aspect-[4/5] overflow-hidden rounded-xl bg-light-300">
      {src ? (
        <Image
          src={src}
          alt=""
          fill
          className="object-cover transition-opacity duration-300 group-hover:opacity-90"
        />
      ) : (
        <div className="flex size-full items-center justify-center text-xs text-light-500">
          No cover image
        </div>
      )}
    </div>
  );
}
