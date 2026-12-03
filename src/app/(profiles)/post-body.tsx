import { postContentClass } from "@/lib/post-content"

/**
 * A post's words. Formatted posts arrive as HTML already cleaned by the profile service (the one
 * place that decides what HTML is allowed); older posts are plain text.
 */
export function PostBody({ body, html }: { body: string; html: string | null }) {
  if (html)
    return <div className={postContentClass} dangerouslySetInnerHTML={{ __html: html }} />
  return <p className="break-words whitespace-pre-line text-slate-800">{body}</p>
}
