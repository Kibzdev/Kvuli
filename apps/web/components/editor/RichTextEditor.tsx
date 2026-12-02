"use client";

import { useCallback } from "react";
import { useEditor, EditorContent, type JSONContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Link from "@tiptap/extension-link";
import Placeholder from "@tiptap/extension-placeholder";
import { cn } from "@/lib/utils";
import styles from "./RichTextEditor.module.css";

// Shared TipTap editor for the case study narrative sections — see
// "CASE STUDIES INFORMATION ARCHITECTURE.md" §3 (<RichTextEditor>, one
// component, one instance per narrative field; eventually reused as a
// single instance on /blog/[id]). Doc §6 says this should live in
// packages/ui once a second consumer needs it — Blog isn't built yet, so
// it lives in apps/web for now rather than standing up a new shared
// package for one consumer. Move it to packages/ui when Blog needs its own.
//
// Deliberately narrow extension set (doc §3's allowed/not-allowed table):
// H3/H4 headings only (H1/H2 are the page template's own heading level),
// bold/italic, bullet/ordered lists, links. No font color/family/size, no
// tables, no inline images — mockups go through <MockupGallery>, not the
// narrative text. `blockquote`/`code`/`codeBlock`/`horizontalRule`/`strike`
// are bundled in StarterKit but not on the doc's allowed list, so they're
// explicitly disabled below rather than left in by default.

export type { JSONContent };

export interface RichTextEditorProps {
  value: JSONContent | null | undefined;
  onChange: (json: JSONContent) => void;
  placeholder?: string;
}

const RichTextEditor = ({ value, onChange, placeholder }: RichTextEditorProps) => {
  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: { levels: [3, 4] },
        blockquote: false,
        code: false,
        codeBlock: false,
        horizontalRule: false,
        strike: false,
      }),
      Link.configure({ openOnClick: false, autolink: true }),
      Placeholder.configure({ placeholder: placeholder ?? "Start writing…" }),
    ],
    content: value ?? undefined,
    // Next.js renders once on the server and once on the client; TipTap's
    // own content warns/mismatches unless the first client render is
    // deferred until after hydration.
    immediatelyRender: false,
    onUpdate: ({ editor: instance }) => onChange(instance.getJSON()),
    editorProps: {
      attributes: { class: styles.prose },
      // Without this, pasting plain text that's hard-wrapped at a fixed
      // column (copied from a text file, terminal, an LLM's output, Word
      // with a fixed width, ...) turns every wrapped line into its own
      // <p> node — a real case study ended up as a staircase of one-line
      // paragraphs instead of flowing prose, which is what actually
      // produced the "different UI between projects" symptom (some
      // content was typed/pasted as real paragraphs, some wasn't). A
      // single newline mid-paragraph is a line-wrap artifact, not an
      // intentional break, so it collapses to a space; a blank line is
      // the real paragraph boundary and is preserved. Only affects
      // plain-text paste — pasted HTML already carries real <p>
      // structure and goes through a separate path untouched.
      transformPastedText(text) {
        return text
          .split(/\n{2,}/)
          .map((paragraph) => paragraph.replace(/\s*\n\s*/g, " ").trim())
          .filter(Boolean)
          .join("\n\n");
      },
    },
  });

  const setLink = useCallback(() => {
    if (!editor) return;
    const previousUrl = (editor.getAttributes("link").href as string | undefined) ?? "";
    // A URL prompt is the simplest correct UI here — a full popover isn't worth building for one field.
    const url = window.prompt("Link URL", previousUrl);
    if (url === null) return; // cancelled
    if (url === "") {
      editor.chain().focus().extendMarkRange("link").unsetLink().run();
      return;
    }
    editor.chain().focus().extendMarkRange("link").setLink({ href: url }).run();
  }, [editor]);

  if (!editor) return null;

  return (
    <div className={styles.wrap}>
      <div className={styles.toolbar}>
        <button
          type="button"
          className={cn(styles.btn, editor.isActive("bold") && styles.btnActive)}
          onClick={() => editor.chain().focus().toggleBold().run()}
          aria-pressed={editor.isActive("bold")}
          aria-label="Bold"
        >
          B
        </button>
        <button
          type="button"
          className={cn(styles.btn, styles.btnItalic, editor.isActive("italic") && styles.btnActive)}
          onClick={() => editor.chain().focus().toggleItalic().run()}
          aria-pressed={editor.isActive("italic")}
          aria-label="Italic"
        >
          I
        </button>
        <span className={styles.sep} />
        <button
          type="button"
          className={cn(styles.btn, editor.isActive("heading", { level: 3 }) && styles.btnActive)}
          onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()}
          aria-pressed={editor.isActive("heading", { level: 3 })}
          aria-label="Heading 3"
        >
          H3
        </button>
        <button
          type="button"
          className={cn(styles.btn, editor.isActive("heading", { level: 4 }) && styles.btnActive)}
          onClick={() => editor.chain().focus().toggleHeading({ level: 4 }).run()}
          aria-pressed={editor.isActive("heading", { level: 4 })}
          aria-label="Heading 4"
        >
          H4
        </button>
        <span className={styles.sep} />
        <button
          type="button"
          className={cn(styles.btn, editor.isActive("bulletList") && styles.btnActive)}
          onClick={() => editor.chain().focus().toggleBulletList().run()}
          aria-pressed={editor.isActive("bulletList")}
          aria-label="Bullet list"
        >
          •—
        </button>
        <button
          type="button"
          className={cn(styles.btn, editor.isActive("orderedList") && styles.btnActive)}
          onClick={() => editor.chain().focus().toggleOrderedList().run()}
          aria-pressed={editor.isActive("orderedList")}
          aria-label="Ordered list"
        >
          1.
        </button>
        <span className={styles.sep} />
        <button
          type="button"
          className={cn(styles.btn, editor.isActive("link") && styles.btnActive)}
          onClick={setLink}
          aria-pressed={editor.isActive("link")}
          aria-label="Link"
        >
          🔗
        </button>
      </div>
      <EditorContent editor={editor} className={styles.content} />
    </div>
  );
};

export default RichTextEditor;
