import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { SHARE_IMAGE, SITE_URL, jsonLd, pageMetadata } from "@/lib/site"
import BlogArticle from "../_components/blog-article"
import { articles } from "../_data/article"
import {
  AnimatedList,
  AnimatedListItem,
  AnimatedPage,
} from "../../_components/page-animations"

type PostContent = { type: "paragraph"; text: string } | { type: "list"; items: string[] }

type Post = {
  key: string
  heading: string
  content: PostContent[]
}

type Article = {
  id: number
  heading: string
  subheading?: string
  slug: string
  date: string
  posts: Post[]
}

type BlogPageProps = {
  params: Promise<{ slug: string }>
}

/** Some headings are stored in capitals; titles read better in sentence case. */
function articleTitle(article: Article): string {
  const h = article.heading.trim()
  if (h !== h.toUpperCase()) return h
  return (h.charAt(0) + h.slice(1).toLowerCase()).replace(/schoolbase/g, "SchoolBase")
}

/** The subheading, or else the opening paragraph cut to search-snippet length. */
function articleDescription(article: Article): string {
  if (article.subheading) return article.subheading
  const first = article.posts
    .flatMap((p) => p.content)
    .find((c) => c.type === "paragraph")
  const text = first && first.type === "paragraph" ? first.text : articleTitle(article)
  return text.length > 160 ? `${text.slice(0, 157).replace(/\s+\S*$/, "")}...` : text
}

/** "28/11/2025" (day/month/year) to "2025-11-28". */
function isoDate(date: string): string | undefined {
  const m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(date)
  return m ? `${m[3]}-${m[2].padStart(2, "0")}-${m[1].padStart(2, "0")}` : undefined
}

// Only the articles above exist; any other address is a real 404 (the loading screen would
// otherwise start the response as 200 before notFound() runs).
export const dynamicParams = false

export function generateStaticParams() {
  return articles.map((a) => ({ slug: a.slug }))
}

export async function generateMetadata({ params }: BlogPageProps): Promise<Metadata> {
  const { slug } = await params
  const article = articles.find((a) => a.slug === slug)
  if (!article) return { title: "Article not found", robots: { index: false } }
  return {
    ...pageMetadata({
      path: `/resources/${article.slug}`,
      title: articleTitle(article),
      description: articleDescription(article),
    }),
    openGraph: {
      title: articleTitle(article),
      description: articleDescription(article),
      url: `/resources/${article.slug}`,
      type: "article",
      images: [SHARE_IMAGE],
      publishedTime: isoDate(article.date),
    },
  }
}

export default async function BlogPage({ params }: BlogPageProps) {
  const { slug } = await params
  const article: Article | undefined = articles.find((a) => a.slug === slug)

  // A real 404, so search engines drop a wrong address instead of indexing an empty page.
  if (!article) notFound()

  const structuredData = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: articleTitle(article),
    description: articleDescription(article),
    datePublished: isoDate(article.date),
    mainEntityOfPage: `${SITE_URL}/resources/${article.slug}`,
    author: { "@type": "Organization", name: "SchoolBase", url: SITE_URL },
    publisher: { "@id": `${SITE_URL}/#organization` },
  }

  return (
    <AnimatedPage>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLd(structuredData) }}
      />
      <BlogArticle title={article.heading} date={article.date}>
        {article.posts.map((post) => (
          <AnimatedList key={post.key} className="mb-8" stagger={0.1}>
            {post.heading && (
              <AnimatedListItem>
                <h2 className="mb-3 text-2xl font-semibold">{post.heading}</h2>
              </AnimatedListItem>
            )}

            {post.content.map((block, i) => {
              if (block.type === "paragraph") {
                return (
                  <AnimatedListItem key={`${post.key}-paragraph-${i}`}>
                    <p className="mb-4">{block.text}</p>
                  </AnimatedListItem>
                )
              }

              if (block.type === "list") {
                return (
                  <AnimatedListItem key={`${post.key}-list-${i}`}>
                    <AnimatedList
                      className="mb-4 list-disc space-y-2 pl-6"
                      stagger={0.08}
                    >
                      {block.items.map((item, j) => (
                        <AnimatedListItem key={`${post.key}-item-${j}`}>
                          {item}
                        </AnimatedListItem>
                      ))}
                    </AnimatedList>
                  </AnimatedListItem>
                )
              }

              return null
            })}
          </AnimatedList>
        ))}
      </BlogArticle>
    </AnimatedPage>
  )
}
