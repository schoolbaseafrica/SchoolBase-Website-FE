import type { Metadata } from "next"
import Link from "next/link"
import Logo from "@/components/logo"

// Pages here set full titles ("Adaeze Nwosu · SchoolBase"); this stops the site-wide
// " | School Base" suffix being added to them.
export const metadata: Metadata = {
  title: "SchoolBase teacher profiles",
  description:
    "Free public profiles for teachers. Follow your teachers and stay in touch.",
}

/**
 * Teacher profiles are shared with students and parents, not school buyers: a plain header with
 * the SchoolBase logo, without the marketing site's navigation or "Consult Us".
 */
export default function ProfilesLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col bg-slate-50">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-4 px-4 py-4 sm:px-6">
          <Link href="/" aria-label="SchoolBase home">
            <Logo />
          </Link>
          {/* A page can put its own action here (a teacher's page: the Support button). */}
          <div id="header-actions" className="flex items-center" />
        </div>
      </header>
      <main className="flex-1">{children}</main>
      <footer className="px-4 py-8 text-center text-sm text-slate-500">
        © {new Date().getFullYear()} SchoolBase ·{" "}
        <Link href="/privacy" className="hover:underline">
          Privacy
        </Link>{" "}
        ·{" "}
        <Link href="/terms" className="hover:underline">
          Terms
        </Link>
      </footer>
    </div>
  )
}
