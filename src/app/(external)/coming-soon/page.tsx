import React from "react"

import ComingSoon from "@/components/coming-soon"
import { AnimatedPage } from "../_components/page-animations"
import { pageMetadata } from "@/lib/site"
export const metadata = pageMetadata({
  path: "/coming-soon",
  title: "Coming soon",
  description: "This part of SchoolBase is on its way.",
  noindex: true,
})

const page = () => {
  return (
    <AnimatedPage>
      <ComingSoon
        pageTitle="Coming Soon"
        message="This page is being crafted with care."
        showNotifyButton={false}
      />
    </AnimatedPage>
  )
}

export default page
