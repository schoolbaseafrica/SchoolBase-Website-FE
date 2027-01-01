import HowItWorksHero from "./_components/how-it-works-hero"
import ReadyToSimplify from "./_components/how-it-works-ready-to-simplify"
import HowItWorksFeaturesPage from "./_components/how-works-features"
import { AnimatedPage } from "../_components/page-animations"
import { pageMetadata } from "@/lib/site"
export const metadata = pageMetadata({
  path: "/how-it-works",
  title: "How it works",
  description:
    "How a school gets started on SchoolBase: set up sessions and classes, invite teachers and parents, then run attendance, results and fees from one place.",
})

const HowItWorks = () => {
  return (
    <AnimatedPage>
      <HowItWorksHero />
      <HowItWorksFeaturesPage />
      <ReadyToSimplify />
    </AnimatedPage>
  )
}

export default HowItWorks
