import type { Metadata } from "next"
import { cookies } from "next/headers"
import { redirect } from "next/navigation"
import { profileRequest, teacherCookie } from "@/lib/teacher-profile"
import { SignInForm } from "./sign-in-form"

export const metadata: Metadata = {
  title: "Your free teacher profile · SchoolBase",
  description:
    "Create a free public profile, share it with your students, and stay in touch long after they leave school.",
}

export default async function TeacherSignInPage() {
  // Only a session the service still accepts counts; an expired cookie just shows sign-in.
  let signedIn = false
  if ((await cookies()).get(teacherCookie)) {
    signedIn = await profileRequest("/me", { teacher: true }).then(
      () => true,
      () => false
    )
  }
  if (signedIn) redirect("/teacher/profile")
  return (
    <div className="mx-auto max-w-xl px-4 py-14">
      <h1 className="text-3xl font-bold">Your free teacher profile</h1>
      <p className="mt-3 text-slate-600">
        A page of your own that students, past and present, can follow. Share it with a
        link or a QR code, and stay in touch long after they leave school.
      </p>
      <div className="mt-8 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
        <SignInForm />
      </div>
    </div>
  )
}
