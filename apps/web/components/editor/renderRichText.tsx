import { Fragment, type ReactNode } from "react";
import type { JSONContent } from "@tiptap/react";

// Node-to-React renderer for TipTap/ProseMirror JSON documents — see
// "CASE STUDIES INFORMATION ARCHITECTURE.md" §3: "a small node-to-React
// renderer ... that maps each node to a Kvuli-styled React element. This is
// a render-time concern only — it never touches the database." Covers
// exactly the node/mark set <RichTextEditor> can produce (heading levels
// 3/4, paragraph, bulletList/orderedList/listItem, bold/italic marks,
// link) — nothing more, since the editor can't produce anything else.
//
// Never uses dangerouslySetInnerHTML — there is no HTML in this data at any
// point (doc §3), so this is a pure data-to-element mapping, not a
// sanitization step someone has to remember to run.
//
// Wired into (root)/work/[id]/page.tsx via components/work/CaseStudyDetail.tsx.

function renderMarks(text: string, marks: JSONContent["marks"]): ReactNode {
  return (marks ?? []).reduce<ReactNode>((acc, mark) => {
    switch (mark.type) {
      case "bold":
        return <strong>{acc}</strong>;
      case "italic":
        return <em>{acc}</em>;
      case "link":
        return (
          <a href={mark.attrs?.href as string} target="_blank" rel="noopener noreferrer">
            {acc}
          </a>
        );
      default:
        return acc;
    }
  }, text);
}

function renderInline(nodes: JSONContent[] | undefined, keyPrefix: string): ReactNode[] {
  return (nodes ?? []).map((node, i) => {
    const key = `${keyPrefix}-${i}`;
    if (node.type === "text") {
      return <Fragment key={key}>{renderMarks(node.text ?? "", node.marks)}</Fragment>;
    }
    if (node.type === "hardBreak") {
      return <br key={key} />;
    }
    return null;
  });
}

/** True for a paragraph with nothing in it but whitespace/non-breaking
 *  spaces — a blank line some editors (or a paste from one) use as a
 *  spacer between "sections" instead of ending the paragraph there.
 *  Skipped at render time rather than shown as a nearly-invisible empty
 *  line; the surrounding paragraphs' own margin already provides spacing. */
function isBlankParagraph(node: JSONContent): boolean {
  if (node.type !== "paragraph") return false;
  const text = (node.content ?? [])
    .filter((child) => child.type === "text")
    .map((child) => child.text ?? "")
    .join("");
  // Strip regular whitespace and U+00A0 (non-breaking space, a common
  // paste artifact — see the RichTextEditor's transformPastedText comment)
  // before checking for emptiness.
  return text.replace(/[\s\u00a0]+/g, "").length === 0;
}

function renderBlock(node: JSONContent, key: string): ReactNode {
  switch (node.type) {
    case "heading": {
      const level = (node.attrs?.level as number | undefined) ?? 3;
      const content = renderInline(node.content, key);
      return level === 4 ? <h4 key={key}>{content}</h4> : <h3 key={key}>{content}</h3>;
    }
    case "paragraph":
      if (isBlankParagraph(node)) return null;
      return <p key={key}>{renderInline(node.content, key)}</p>;
    case "bulletList":
      return (
        <ul key={key}>
          {(node.content ?? []).map((item, i) => renderBlock(item, `${key}-${i}`))}
        </ul>
      );
    case "orderedList":
      return (
        <ol key={key}>
          {(node.content ?? []).map((item, i) => renderBlock(item, `${key}-${i}`))}
        </ol>
      );
    case "listItem":
      return (
        <li key={key}>
          {(node.content ?? []).map((child, i) => renderBlock(child, `${key}-${i}`))}
        </li>
      );
    default:
      return null;
  }
}

/** Same document → React mapping as renderRichText, but returns the raw
 *  array of top-level block elements instead of a single Fragment — for a
 *  caller that needs to act on each block individually (e.g.
 *  CaseStudyDetail's per-paragraph scroll-stagger animation on the Build/
 *  Outcome sections), where a Fragment would count as one opaque child to
 *  React.Children utilities. Returns null under the same empty/missing
 *  conditions as renderRichText. */
export function renderRichTextBlocks(doc: JSONContent | null | undefined): ReactNode[] | null {
  if (!doc?.content || doc.content.length === 0) return null;
  return doc.content.map((node, i) => renderBlock(node, `n-${i}`));
}

/** Renders one TipTap/ProseMirror JSON document — a case study's
 *  problem_content/build_content/outcome_content, or a blog post body —
 *  into React elements. Returns null for empty or missing content, so a
 *  caller can conditionally render a section only when there's something in it. */
export function renderRichText(doc: JSONContent | null | undefined): ReactNode {
  const blocks = renderRichTextBlocks(doc);
  return blocks ? <>{blocks}</> : null;
}
