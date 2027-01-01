import React from "react"
import AboutHero from "./_components/about-hero"
import AboutPerks from "./_components/about-perks"
import AboutValues from "./_components/about-values"
import { AnimatedPage } from "../_components/page-animations"
import { pageMetadata } from "@/lib/site"
export const metadata = pageMetadata({
  path: "/about",
  title: "About us",
  description:
    "SchoolBase is an all-in-one school management system for African schools that automates daily work and keeps administrators, teachers, parents and students connected.",
})

const page = () => {
  return (
    <AnimatedPage className="min-h-screen">
      <AboutHero />
      <AboutPerks />
      <AboutValues />
    </AnimatedPage>
  )
}

export default page
