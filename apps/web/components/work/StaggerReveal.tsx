"use client";

import { motion, type Variants } from "framer-motion";
import type { ReactNode } from "react";

// Per-paragraph "fall into place" scroll reveal — each top-level rich-text
// block (paragraph, heading, list) animates in individually with an
// increasing delay via framer-motion's staggerChildren, rather than the
// whole section fading in as one piece the way <Reveal> (still used for
// everything else on this page, including the Challenge section) does.
// Takes the raw block array from renderRichTextBlocks() rather than the
// single Fragment renderRichText() returns — a Fragment counts as one
// opaque child, so there'd be nothing to stagger.
const container: Variants = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.14, delayChildren: 0.05 } },
};
const item: Variants = {
  hidden: { opacity: 0, y: 28 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.6, ease: "easeOut" } },
};

interface StaggerRevealProps {
  blocks: ReactNode[];
  className?: string;
}

const StaggerReveal = ({ blocks, className }: StaggerRevealProps) => (
  <motion.div
    className={className}
    initial="hidden"
    whileInView="visible"
    viewport={{ once: true, amount: 0.15 }}
    variants={container}
  >
    {blocks.map((block, i) => (
      // Spacing lives here on the wrapper, not on the block's own margin
      // rules (.prose p, .prose h3, ...) — those still apply visually, but
      // wrapping each block in its own div means it's always the sole
      // (and so :last-child) element of that div, which would zero every
      // block's bottom margin under the CSS's existing "no trailing gap"
      // rule, not just the true last one. Controlling it explicitly here
      // sidesteps that instead of fighting it.
      <motion.div key={i} variants={item} style={{ marginBottom: i === blocks.length - 1 ? 0 : 22 }}>
        {block}
      </motion.div>
    ))}
  </motion.div>
);

export default StaggerReveal;
