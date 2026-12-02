"use client";

import { motion, type Variants } from "framer-motion";
import type { ReactNode } from "react";

// Scroll-triggered fade-up, standing in for the
// "WardPulse_CaseStudy_Presentation.html" reference's vanilla
// IntersectionObserver + .fade-up class (same 24px rise, same "only once"
// behavior) via framer-motion instead. A dedicated "use client" leaf
// component rather than converting the whole CaseStudyDetail page to a
// Client Component — CaseStudyDetail stays a Server Component and renders
// this around server-produced JSX, same composition pattern as any other
// Server Component wrapping a Client Component.
const variants: Variants = {
  hidden: { opacity: 0, y: 24 },
  visible: { opacity: 1, y: 0 },
};

interface RevealProps {
  children: ReactNode;
  delay?: number;
  className?: string;
  /** Passed straight to <motion.tag> — defaults to a div, but the hero and
   *  section wrappers need this to stay a <section>/etc. rather than
   *  introduce an extra nested <div>. */
  as?: "div" | "section";
}

const Reveal = ({ children, delay = 0, className, as = "div" }: RevealProps) => {
  const MotionTag = as === "section" ? motion.section : motion.div;
  return (
    <MotionTag
      className={className}
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, amount: 0.15 }}
      variants={variants}
      transition={{ duration: 0.6, ease: "easeOut", delay }}
    >
      {children}
    </MotionTag>
  );
};

export default Reveal;
