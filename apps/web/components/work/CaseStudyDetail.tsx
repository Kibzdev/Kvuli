import Link from "next/link";
import type { JSONContent } from "@tiptap/react";
import { cn } from "@/lib/utils";
import { syne, instrumentSans, jetbrainsMono, dmSerifDisplay } from "@/lib/fonts";
import { renderRichText, renderRichTextBlocks } from "@/components/editor/renderRichText";
import type { PublicCaseStudyDetail } from "@/lib/api/public-case-studies";
import type { CaseStudyFeatureRow } from "@/lib/api/case-studies";
import Reveal from "./Reveal";
import StaggerReveal from "./StaggerReveal";
import styles from "./CaseStudyDetail.module.css";

// The public case study detail page — redesigned after
// "WardPulse_CaseStudy_Presentation.html". See CaseStudyDetail.module.css's
// header comment for the specific departures from that reference and why.
// No nav/footer here — (root)/layout.tsx already renders the shared ones
// around every public page.

/** A TipTap doc with at least one node carrying real inline content —
 *  distinguishes "the editor genuinely wrote something" from the default
 *  empty state (a single contentless paragraph), so a case study that's
 *  still a work-in-progress doesn't render a section with nothing under it. */
function hasContent(doc: JSONContent | null | undefined): boolean {
  return Boolean(doc?.content?.some((node) => node.content && node.content.length > 0));
}

const looksLikeUrl = (value: string) => /^https?:\/\//.test(value);

type StoryVariant = "light" | "teal" | "plain";

const StoryPanel = ({
  label,
  content,
  variant,
  delay = 0,
}: {
  label: string;
  content: JSONContent | null;
  variant: StoryVariant;
  delay?: number;
}) => {
  if (!hasContent(content)) return null;

  // Build and Outcome get the fuller treatment on request: each paragraph/
  // heading/list "falls into place" on its own delayed beat via
  // <StaggerReveal> (see that file), a narrower reading column, larger
  // type, and — for Build specifically, on its dark teal panel — lime
  // headers for contrast instead of plain white. Challenge (light) keeps
  // the simpler single-fade <Reveal> + full-width prose it always had.
  const isStaggered = variant === "teal" || variant === "plain";
  const proseClassName = cn(
    styles.prose,
    variant === "teal" && styles.proseInvert,
    isStaggered && styles.proseFeature,
  );

  return (
    <Reveal delay={delay}>
      <div
        className={cn(
          styles.storyPanel,
          variant === "light" && styles.storyLight,
          variant === "teal" && styles.storyTeal,
          variant === "plain" && styles.storyPlain,
        )}
      >
        <div className={styles.storyHeadline}>
          <span className={styles.storyDash} />
          <h3>{label}</h3>
        </div>
        {isStaggered ? (
          <StaggerReveal blocks={renderRichTextBlocks(content) ?? []} className={proseClassName} />
        ) : (
          <div className={proseClassName}>{renderRichText(content)}</div>
        )}
      </div>
    </Reveal>
  );
};

const FeatureChecklist = ({ features }: { features: CaseStudyFeatureRow[] }) => {
  if (features.length === 0) return null;

  const groups = new Map<string, CaseStudyFeatureRow[]>();
  const ungrouped: CaseStudyFeatureRow[] = [];
  for (const row of features) {
    const group = row.feature?.group;
    if (group) {
      const list = groups.get(group) ?? [];
      list.push(row);
      groups.set(group, list);
    } else {
      ungrouped.push(row);
    }
  }

  const renderRow = (row: CaseStudyFeatureRow) => (
    <li key={row.id} className={styles.featureItem}>
      <span className={styles.featureCheck}>✓</span>
      <div className={styles.featureBody}>
        <div className={styles.featureName}>
          {row.featureId && <span className={styles.libDot} />}
          {row.feature?.name ?? row.customName}
        </div>
        {row.descriptionOverride && <div className={styles.featureDesc}>{row.descriptionOverride}</div>}
      </div>
    </li>
  );

  const hasLibraryLinked = features.some((f) => f.featureId);

  return (
    <Reveal as="section" className={styles.gallerySection}>
      <div className={styles.featureSectionHead}>
        <div className={styles.sectionEyebrow}>What&apos;s included</div>
        <h2 className={styles.sectionHeading}>Core features of this build</h2>
      </div>

      <div className={styles.featureGroups}>
        {[...groups.entries()].map(([group, rows]) => (
          <div key={group}>
            <div className={styles.featureGroupTitle}>{group}</div>
            <ul className={styles.featureList}>{rows.map(renderRow)}</ul>
          </div>
        ))}
        {ungrouped.length > 0 && (
          <div>
            {groups.size > 0 && <div className={styles.featureGroupTitle}>Also included</div>}
            <ul className={styles.featureList}>{ungrouped.map(renderRow)}</ul>
          </div>
        )}
      </div>

      {hasLibraryLinked && (
        <div className={styles.featureLegend}>
          <div className={styles.legendItem}><span className={styles.libDot} /> Also appears in our capability comparison — filterable across all projects</div>
          <div className={styles.legendItem}>No dot — built specifically for this client</div>
        </div>
      )}
    </Reveal>
  );
};

const CaseStudyDetail = ({ caseStudy }: { caseStudy: PublicCaseStudyDetail }) => {
  const serviceNames = caseStudy.services;
  const categoryIcon = caseStudy.category?.icon && !looksLikeUrl(caseStudy.category.icon) ? caseStudy.category.icon : null;

  return (
    <div className={cn(styles.page, syne.variable, instrumentSans.variable, jetbrainsMono.variable, dmSerifDisplay.variable)}>
      <div className={styles.breadcrumb}>
        <Link href="/work">Work</Link>
        <span className={styles.breadcrumbSep}>/</span>
        <span>{caseStudy.projectName}</span>
      </div>

      {/* HERO — a large dark rounded panel; see CSS header comment for why
          this is a boxed panel rather than the reference's full-bleed
          section. */}
      <Reveal as="section" className={styles.heroPanel}>
        <div className={styles.heroGlowA} />
        <div className={styles.heroGlowB} />
        <div className={styles.heroContent}>
          <div className={styles.heroTop}>
            <div className={styles.heroTitleBlock}>
              <div className={styles.heroEyebrow}>Case Study</div>
              <h1 className={styles.projectName}>{caseStudy.projectName}</h1>
              {caseStudy.clientName && (
                <div className={styles.clientName}>Built for <strong>{caseStudy.clientName}</strong></div>
              )}
            </div>
            {caseStudy.category && (
              <div className={styles.heroBadges}>
                <span className={styles.categoryBadge}>
                  {categoryIcon && <span>{categoryIcon}</span>} {caseStudy.category.name}
                </span>
              </div>
            )}
          </div>

          {caseStudy.summary && <p className={styles.summary}>{caseStudy.summary}</p>}

          {serviceNames.length > 0 && (
            <div className={styles.tagRow}>
              <span className={styles.tagLabel}>Services</span>
              {serviceNames.map((service) => (
                <span key={service.id} className={cn(styles.chip, styles.chipService)}>{service.name}</span>
              ))}
            </div>
          )}
          {caseStudy.technologies.length > 0 && (
            <div className={styles.tagRow}>
              <span className={styles.tagLabel}>Technologies</span>
              {caseStudy.technologies.map((tech) => (
                <span key={tech.id} className={cn(styles.chip, styles.chipTech)}>{tech.name}</span>
              ))}
            </div>
          )}
        </div>
      </Reveal>

      <div className={styles.cover}>
        {caseStudy.coverImageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element -- ImageKit CDN URL, arbitrary aspect ratio filled via CSS object-fit
          <img src={caseStudy.coverImageUrl} alt="" className={styles.coverImg} />
        ) : (
          <div className={styles.coverPlaceholder}>
            <span className={styles.coverLabel}>Cover image not uploaded yet</span>
          </div>
        )}
      </div>

      {/* MOCKUP GALLERY — real case_study_images; the section doesn't
          render at all when there aren't any (no fake tiles). Modified
          per explicit request: smaller tiles, 4 columns instead of 2. */}
      {caseStudy.images.length > 0 && (
        <Reveal as="section" className={styles.gallerySection}>
          <div className={styles.sectionEyebrow}>Mockup Gallery</div>
          <h2 className={styles.sectionHeading}>A closer look</h2>
          <div className={styles.galleryGrid}>
            {caseStudy.images.map((image) => (
              <div key={image.id} className={styles.galleryTile}>
                {image.mediaType === "video" ? (
                  <video src={image.url} muted controls />
                ) : (
                  // eslint-disable-next-line @next/next/no-img-element -- ImageKit CDN URL
                  <img src={image.url} alt={image.altText ?? ""} />
                )}
              </div>
            ))}
          </div>
        </Reveal>
      )}

      {/* STORY — Challenge is its own full-width panel (see CSS header
          comment for the reference's per-item/card layout this
          deliberately doesn't reproduce); Build and Outcome sit side by
          side in one row instead of stacking, per explicit request. */}
      <StoryPanel label="The Challenge" content={caseStudy.problemContent} variant="light" />
      <div className={styles.storyRow}>
        <StoryPanel label="The Build" content={caseStudy.buildContent} variant="teal" />
        <StoryPanel label="The Outcome" content={caseStudy.outcomeContent} variant="plain" />
      </div>

      <hr className={styles.divider} />

      <FeatureChecklist features={caseStudy.features} />

      {caseStudy.features.length > 0 && (
        <Reveal className={styles.compareBanner}>
          <div>
            <h4>Need these exact features?</h4>
            <p>Check your own requirements list against every project we&apos;ve shipped — see who&apos;s already built what you need.</p>
          </div>
          {/* The real match-score tool (/work?features=a,b,c) isn't built
              yet — see "FEATURES INFORMATION ARCHITECTURE.md" §5/§7, a
              deliberately later build. Links to /work for now. */}
          <Link href="/work" className={styles.compareBtn}>Compare against your requirements →</Link>
        </Reveal>
      )}

      {caseStudy.technologies.length > 0 && (
        <Reveal as="section" className={styles.stackStrip}>
          <div className={styles.sectionEyebrow}>Full Stack</div>
          <h2 className={styles.sectionHeading} style={{ fontSize: 20 }}>Built with</h2>
          <div className={styles.chipWrap}>
            {caseStudy.technologies.map((tech) => (
              <span key={tech.id} className={cn(styles.chip, styles.chipTech)}>{tech.name}</span>
            ))}
          </div>
        </Reveal>
      )}

      {/* FINAL CTA — intentionally unchanged, only wrapped for a
          consistent entrance animation. */}
      <Reveal className={styles.finalCta}>
        <h2>Have a similar project in mind?</h2>
        <p>Tell us what you&apos;re building — we&apos;ll tell you exactly how we&apos;d approach it.</p>
        <Link href="/contact" className={styles.ctaBtn}>Build your software with us</Link>
      </Reveal>
    </div>
  );
};

export default CaseStudyDetail;
