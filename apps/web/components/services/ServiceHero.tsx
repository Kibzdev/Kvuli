"use client"
import React from "react";
import type { ServiceHeroProps } from "@/types";

const ServiceHero = ({
  title,
  positioning,
  ctaLabel,
  ctaHref,
  backgroundImage
}: ServiceHeroProps) => {
  return (
    <section
      className="relative flex min-h-[70vh] w-full items-center justify-center"
      style={
        backgroundImage
          ? {
              backgroundImage: `url(${backgroundImage})`,
              backgroundSize: "cover",
              backgroundPosition: "center"
            }
          : undefined
      }
    >
      {/* Overlay */}
      <div className="absolute inset-0 bg-black/60" />

      {/* Content */}
      <div className="relative z-10 mx-auto max-w-4xl px-6 text-center text-white">
        <h1 className="text-3xl font-semibold tracking-tight md:text-4xl lg:text-5xl">
          {title}
        </h1>

        <p className="mt-6 text-base leading-relaxed text-white/90 md:text-lg lg:text-xl">
          {positioning}
        </p>

        {ctaLabel && ctaHref && (
          <div className="mt-10">
            <a
              href={ctaHref}
              className="inline-flex items-center justify-center rounded-lg bg-white px-6 py-3 text-sm font-medium text-black transition hover:bg-white/90"
            >
              {ctaLabel}
            </a>
          </div>
        )}
      </div>
    </section>
  );
};

export default ServiceHero;
