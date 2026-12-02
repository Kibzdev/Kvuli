import { Syne, Instrument_Sans, JetBrains_Mono, DM_Serif_Display } from "next/font/google";

// Shared Syne / Instrument Sans / JetBrains Mono trio — originally scoped
// to the admin "New <thing>" editor forms (New Case Study, New Service,
// ...) rather than the root layout (which uses Manrope/Outfit), so the
// rest of the admin app was unaffected. Now also used by the public case
// study detail page (see components/work/CaseStudyDetail.tsx) for its
// mono/eyebrow labels and body copy — moved here from app/admin/forms/
// once a second, non-admin consumer needed it, rather than duplicating the
// font config or importing across the admin/public boundary. Self-hosted
// by Next at build time, no runtime request to Google Fonts.
export const syne = Syne({
  subsets: ["latin"],
  weight: ["600", "700", "800"],
  variable: "--font-syne",
  display: "swap",
});

export const instrumentSans = Instrument_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-instrument-sans",
  display: "swap",
});

export const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-jetbrains-mono",
  display: "swap",
});

// Headline serif for the case study detail page only — the
// "WardPulse_CaseStudy_Presentation.html" reference's --fd, used for its
// hero/section headlines and italic accent words. Not used anywhere else
// on the site (Syne stays the brand display face elsewhere), so it's kept
// as its own opt-in export rather than folded into the trio above.
export const dmSerifDisplay = DM_Serif_Display({
  subsets: ["latin"],
  weight: ["400"],
  style: ["normal", "italic"],
  variable: "--font-dm-serif",
  display: "swap",
});
