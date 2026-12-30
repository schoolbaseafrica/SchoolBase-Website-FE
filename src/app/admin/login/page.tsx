import type { Metadata } from "next"
import { LoginForm } from "./login-form"

export const metadata: Metadata = {
  title: "Operator sign in",
  robots: { index: false, follow: false },
}

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ expired?: string }>
}) {
  const { expired } = await searchParams
  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-12">
      <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-8 shadow-sm">
        <p className="text-sm font-bold tracking-widest text-red-600">SCHOOLBASE</p>
        <h1 className="mt-4 text-3xl font-bold">Operator sign in</h1>
        <p className="mt-2 text-slate-600">Private school operations workspace</p>
        {expired === "1" && (
          <p
            role="status"
            className="mt-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900"
          >
            Your session ended. Sign in again to continue.
          </p>
        )}
        <LoginForm />
      </div>
    </main>
  )
}
