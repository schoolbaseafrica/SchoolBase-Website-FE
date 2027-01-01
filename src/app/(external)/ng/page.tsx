import HomeDemo from "../_components/home-demo"
import HomeForWho from "../_components/home-for-who"
import HomeHero from "../_components/home-hero"
import HomeTestimonial from "../_components/home-testimonial"
import HomeWhyUs from "../_components/home-why-us"
import HomeAboutSection from "../_components/home-about-us"
import HomeHowItWorks from "../_components/home-how-it-works"
import HomeFAQ from "../_components/home-faq"
import { AnimatedPage } from "../_components/page-animations"
import { pageMetadata } from "@/lib/site"
export const metadata = pageMetadata({
  path: "/ng",
  title: "School management software for Nigerian schools",
  description:
    "SchoolBase for Nigerian schools: NFC card and face attendance, results and report cards, WAEC and NECO results, school fees with online payment in naira, timetables and parent portals in one place.",
})

export default function Home() {
  return (
    <AnimatedPage className="min-h-screen">
      <HomeHero />
      <HomeAboutSection />
      <HomeHowItWorks />
      <HomeWhyUs />
      <HomeForWho />
      <HomeTestimonial />
      <HomeFAQ />
      <HomeDemo />
    </AnimatedPage>
  )
}
