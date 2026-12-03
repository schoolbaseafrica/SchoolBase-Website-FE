"use client"

import { useEffect, useRef, useState } from "react"
import {
  EditorContent,
  textblockTypeInputRule,
  useEditor,
  useEditorState,
  type Editor,
} from "@tiptap/react"
import Heading from "@tiptap/extension-heading"
import StarterKit from "@tiptap/starter-kit"
import { Color, TextStyle } from "@tiptap/extension-text-style"
import { marked } from "marked"
import { postContentClass } from "@/lib/post-content"

/** Colours that stay readable on white and in email (all at least 4.5:1 contrast). */
export const TEXT_COLOURS = [
  { name: "Red", value: "#dc2626" },
  { name: "Orange", value: "#c2410c" },
  { name: "Green", value: "#15803d" },
  { name: "Blue", value: "#2563eb" },
  { name: "Purple", value: "#7c3aed" },
  { name: "Pink", value: "#db2777" },
  { name: "Grey", value: "#475569" },
]

/**
 * Two heading sizes, stored as h2 and h3 (the page title is the h1). Markdown "# " makes the big
 * one and "## " (or deeper) the small one, typed or pasted.
 */
const PostHeading = Heading.extend({
  addInputRules() {
    return [
      textblockTypeInputRule({
        find: /^#\s$/,
        type: this.type,
        getAttributes: { level: 2 },
      }),
      textblockTypeInputRule({
        find: /^#{2,6}\s$/,
        type: this.type,
        getAttributes: { level: 3 },
      }),
    ]
  },
}).configure({ levels: [2, 3] })

/** Markdown headings from a paste, mapped the same way: h1 → big (h2), anything deeper → small (h3). */
export function shiftHeadings(html: string) {
  return html.replace(
    /<(\/?)h([1-6])(?=[\s>])/g,
    (_match, slash: string, level: string) => `<${slash}h${level === "1" ? 2 : 3}`
  )
}

/** Pasted plain text that is clearly Markdown is turned into formatting. */
const MARKDOWN =
  /(^|\n)\s{0,3}(#{1,6}\s|[-*+]\s|\d+[.)]\s|>\s)|\*\*[^*\n]+\*\*|__[^_\n]+__|\[[^\]\n]+\]\([^)\s]+\)|`[^`\n]+`/

function looksLikeMarkdown(text: string) {
  return MARKDOWN.test(text)
}

/** A link address as typed: bare "example.com" becomes https; anything not web or email is refused. */
export function linkAddress(raw: string) {
  const text = raw.trim()
  if (!text) return null
  if (/^mailto:[^\s@]+@[^\s@]+$/i.test(text)) return text
  if (/^[^\s@:/]+@[^\s@]+\.[^\s@]+$/.test(text)) return `mailto:${text}`
  const withScheme = /^https?:\/\//i.test(text)
    ? text
    : /^[a-z][a-z0-9+.-]*:/i.test(text)
      ? null
      : `https://${text}`
  if (!withScheme) return null
  try {
    const url = new URL(withScheme)
    return url.hostname.includes(".") ? url.toString() : null
  } catch {
    return null
  }
}

export function usePostEditor(label: string) {
  // The paste handler is created with the editor, so it reaches the editor through this.
  const editorRef = useRef<Editor | null>(null)
  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({
        heading: false,
        link: {
          openOnClick: false,
          autolink: true,
          defaultProtocol: "https",
          protocols: ["https", "http", "mailto"],
          isAllowedUri: (url, context) =>
            /^(https?:\/\/|mailto:)/i.test(url) && context.defaultValidate(url),
        },
      }),
      PostHeading,
      TextStyle,
      Color,
    ],
    editorProps: {
      attributes: {
        "aria-label": label,
        "aria-multiline": "true",
        role: "textbox",
        class: `${postContentClass} min-h-32 rounded-b-xl px-4 py-3 outline-none`,
      },
      handlePaste(view, event) {
        const data = event.clipboardData
        if (!data || data.getData("text/html")) return false
        const text = data.getData("text/plain")
        if (!text || !looksLikeMarkdown(text)) return false
        const html = shiftHeadings(
          marked.parse(text, { async: false, gfm: true, breaks: true })
        )
        // insertContent runs the HTML through the editor's own schema: anything it doesn't
        // support (images, tables, raw HTML) is reduced to text, and the service cleans again.
        editorRef.current?.chain().focus().insertContent(html).run()
        return true
      },
    },
  })
  useEffect(() => {
    editorRef.current = editor
  }, [editor])
  return editor
}

function ToolButton({
  label,
  active,
  onClick,
  children,
}: {
  label: string
  active?: boolean
  onClick: () => void
  children: React.ReactNode
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      aria-pressed={active}
      onMouseDown={(event) => event.preventDefault()}
      onClick={onClick}
      className={`flex h-8 min-w-8 items-center justify-center rounded-md px-2 text-sm hover:bg-slate-100 ${active ? "bg-slate-200 text-slate-950" : "text-slate-700"}`}
    >
      {children}
    </button>
  )
}

/** Waits for the editor (it is created after the page loads), then shows it with its toolbar. */
export function PostEditor({ editor }: { editor: Editor | null }) {
  if (!editor)
    return <div className="mt-1 min-h-44 rounded-xl border border-slate-300 bg-white" />
  return <ReadyEditor editor={editor} />
}

// Subscribes to the editor from its first render: started with no editor, the formatting state
// never updated.
function ReadyEditor({ editor }: { editor: Editor }) {
  const [panel, setPanel] = useState<"link" | "colour" | null>(null)
  const [address, setAddress] = useState("")
  const [linkError, setLinkError] = useState<string | null>(null)
  const state = useEditorState({
    editor,
    selector: ({ editor }) => ({
      bold: editor.isActive("bold"),
      italic: editor.isActive("italic"),
      underline: editor.isActive("underline"),
      strike: editor.isActive("strike"),
      h2: editor.isActive("heading", { level: 2 }),
      h3: editor.isActive("heading", { level: 3 }),
      bullets: editor.isActive("bulletList"),
      numbers: editor.isActive("orderedList"),
      quote: editor.isActive("blockquote"),
      link: editor.isActive("link"),
      colour: (editor.getAttributes("textStyle").color as string | undefined) ?? null,
    }),
  })

  const chain = () => editor.chain().focus()
  function openLink() {
    setLinkError(null)
    setAddress((editor.getAttributes("link").href as string | undefined) ?? "")
    setPanel(panel === "link" ? null : "link")
  }
  function applyLink() {
    if (!address.trim()) {
      chain().extendMarkRange("link").unsetLink().run()
      return setPanel(null)
    }
    const href = linkAddress(address)
    if (!href)
      return setLinkError("Enter a web address (example.com) or an email address.")
    if (editor.state.selection.empty && !editor.isActive("link"))
      chain()
        .insertContent({
          type: "text",
          text: href.replace(/^mailto:/, ""),
          marks: [{ type: "link", attrs: { href } }],
        })
        .run()
    else chain().extendMarkRange("link").setLink({ href }).run()
    setPanel(null)
  }

  return (
    <div className="mt-1 rounded-xl border border-slate-300 bg-white focus-within:border-red-500">
      <div
        role="toolbar"
        aria-label="Formatting"
        className="flex flex-wrap items-center gap-0.5 border-b border-slate-200 px-2 py-1"
      >
        <ToolButton
          label="Bold"
          active={state.bold}
          onClick={() => chain().toggleBold().run()}
        >
          <strong>B</strong>
        </ToolButton>
        <ToolButton
          label="Italic"
          active={state.italic}
          onClick={() => chain().toggleItalic().run()}
        >
          <em>I</em>
        </ToolButton>
        <ToolButton
          label="Underline"
          active={state.underline}
          onClick={() => chain().toggleUnderline().run()}
        >
          <span className="underline">U</span>
        </ToolButton>
        <ToolButton
          label="Strikethrough"
          active={state.strike}
          onClick={() => chain().toggleStrike().run()}
        >
          <span className="line-through">S</span>
        </ToolButton>
        <span aria-hidden className="mx-1 h-5 w-px bg-slate-200" />
        <ToolButton
          label="Heading"
          active={state.h2}
          onClick={() => chain().toggleHeading({ level: 2 }).run()}
        >
          H1
        </ToolButton>
        <ToolButton
          label="Subheading"
          active={state.h3}
          onClick={() => chain().toggleHeading({ level: 3 }).run()}
        >
          H2
        </ToolButton>
        <ToolButton
          label="Bulleted list"
          active={state.bullets}
          onClick={() => chain().toggleBulletList().run()}
        >
          •≡
        </ToolButton>
        <ToolButton
          label="Numbered list"
          active={state.numbers}
          onClick={() => chain().toggleOrderedList().run()}
        >
          1.
        </ToolButton>
        <ToolButton
          label="Quote"
          active={state.quote}
          onClick={() => chain().toggleBlockquote().run()}
        >
          ❝
        </ToolButton>
        <span aria-hidden className="mx-1 h-5 w-px bg-slate-200" />
        <ToolButton
          label="Link"
          active={state.link || panel === "link"}
          onClick={openLink}
        >
          🔗
        </ToolButton>
        <ToolButton
          label="Text colour"
          active={panel === "colour"}
          onClick={() => setPanel(panel === "colour" ? null : "colour")}
        >
          <span
            className="border-b-4 leading-none font-semibold"
            style={{ borderColor: state.colour ?? "#1e293b" }}
          >
            A
          </span>
        </ToolButton>
        <ToolButton
          label="Clear formatting"
          onClick={() => chain().unsetAllMarks().clearNodes().run()}
        >
          ⨯
        </ToolButton>
      </div>

      {panel === "link" && (
        <div className="flex flex-col gap-1 border-b border-slate-200 px-3 py-2">
          <div className="flex flex-wrap items-center gap-2">
            <label className="flex min-w-0 flex-1 items-center gap-2 text-sm">
              Link to
              <input
                autoFocus
                value={address}
                onChange={(event) => setAddress(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter") {
                    event.preventDefault()
                    applyLink()
                  }
                  if (event.key === "Escape") setPanel(null)
                }}
                placeholder="example.com or name@example.com"
                className="min-w-0 flex-1 rounded-lg border border-slate-300 px-3 py-1.5 outline-none focus:border-red-500"
              />
            </label>
            <button
              type="button"
              onClick={applyLink}
              className="rounded-full bg-slate-900 px-3 py-1.5 text-sm font-semibold text-white"
            >
              Apply
            </button>
            {state.link && (
              <button
                type="button"
                onClick={() => {
                  chain().extendMarkRange("link").unsetLink().run()
                  setPanel(null)
                }}
                className="text-sm text-slate-500 underline"
              >
                Remove link
              </button>
            )}
          </div>
          {linkError && (
            <span role="alert" className="text-xs text-red-700">
              {linkError}
            </span>
          )}
        </div>
      )}

      {panel === "colour" && (
        <div
          role="group"
          aria-label="Text colours"
          className="flex flex-wrap items-center gap-2 border-b border-slate-200 px-3 py-2"
        >
          <button
            type="button"
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => {
              chain().unsetColor().run()
              setPanel(null)
            }}
            className="rounded-full border border-slate-300 px-3 py-1 text-sm"
          >
            Default
          </button>
          {TEXT_COLOURS.map((colour) => (
            <button
              key={colour.value}
              type="button"
              aria-label={colour.name}
              title={colour.name}
              aria-pressed={state.colour === colour.value}
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => {
                chain().setColor(colour.value).run()
                setPanel(null)
              }}
              className="h-7 w-7 rounded-full ring-offset-2 aria-pressed:ring-2 aria-pressed:ring-slate-900"
              style={{ backgroundColor: colour.value }}
            />
          ))}
        </div>
      )}

      <EditorContent editor={editor} />
    </div>
  )
}
