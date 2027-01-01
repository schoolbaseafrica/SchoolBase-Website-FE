import Link from "next/link"
import { ArrowRight, Check } from "lucide-react"
import { Button } from "@/components/ui/button"
import { SectionWave } from "@/components/section-wave"
import { AnimatedBlock, AnimatedPage } from "../_components/page-animations"
import { jsonLd, pageMetadata } from "@/lib/site"

export const metadata = pageMetadata({
  path: "/pricing",
  title: "Pricing: priced by school size",
  description:
    "SchoolBase is priced by the size of your school, so small and large schools can all come on board. Contact us with your number of pupils for a quote.",
})

const included = [
  "Your own SchoolBase, with your school's address, name and logo",
  "Attendance for students and staff",
  "Results, report cards and class broadsheets",
  "Fees, discounts and online payment",
  "Timetables, sessions, terms, classes and subjects",
  "Portals for administrators, teachers, parents and students",
  "We set up your school's SchoolBase with you",
]

const affects = [
  {
    title: "The size of your school",
    text: "How many pupils you have. A small school pays less than a large one, so every school can afford to join.",
  },
  {
    title: "Optional extras you switch on",
    text: "Some features, such as the AI assistant for teachers, are extras. They stay off unless your school chooses them.",
  },
]

const questions = [
  {
    q: "How much does SchoolBase cost?",
    a: "It depends on the size of your school. We price SchoolBase by the number of pupils so that small and large schools can all come on board. Contact us with your school's details and we will send you a quote.",
  },
  {
    q: "Can a small school afford SchoolBase?",
    a: "Yes. Because the price follows the size of the school, a small school pays less than a large one.",
  },
  {
    q: "Are there optional extras?",
    a: "Yes. Some features, such as the AI assistant that drafts report-card remarks and lesson notes for teachers, are optional. They stay off unless your school chooses to switch them on.",
  },
  {
    q: "What happens if a payment is late?",
    a: "Paid features pause until the payment is made. Your school's records are never locked away or deleted.",
  },
]

const structuredData = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: questions.map(({ q, a }) => ({
    "@type": "Question",
    name: q,
    acceptedAnswer: { "@type": "Answer", text: a },
  })),
}

export default function PricingPage() {
  return (
    <AnimatedPage className="site-home bg-[#fdfcfc] text-[#252525]">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLd(structuredData) }}
      />

      <section className="site-section site-hero-gradient relative pt-16 pb-28 md:pt-24 md:pb-36">
        <AnimatedBlock className="site-wrap mx-auto max-w-3xl text-center">
          <p className="site-eyebrow">PRICING</p>
          <h1 className="site-heading mt-4">
            Priced for <span className="text-accent">every school</span>
          </h1>
          <p className="mx-auto mt-6 max-w-2xl text-lg leading-8 text-[#656565]">
            SchoolBase is priced by the size of your school, so small schools and large
            ones can all come on board. Tell us about your school and we will send you a
            quote.
          </p>
          <div className="mt-9 flex justify-center">
            <Button asChild className="site-button">
              <Link href="/contact-us">
                Get a quote <ArrowRight className="size-4" />
              </Link>
            </Button>
          </div>
        </AnimatedBlock>
        <SectionWave to="#ffffff" />
      </section>

      <section className="site-section bg-white py-20 md:py-24">
        <div className="site-wrap grid gap-12 lg:grid-cols-2 lg:gap-20">
          <AnimatedBlock variant="left">
            <h2 className="text-2xl font-bold md:text-3xl">Included for every school</h2>
            <ul className="mt-6 space-y-4">
              {included.map((item) => (
                <li key={item} className="flex gap-3 text-lg leading-7 text-[#444]">
                  <Check className="text-accent mt-1 size-5 shrink-0" />
                  {item}
                </li>
              ))}
            </ul>
          </AnimatedBlock>
          <AnimatedBlock variant="right">
            <h2 className="text-2xl font-bold md:text-3xl">What your price depends on</h2>
            <div className="mt-6 space-y-4">
              {affects.map(({ title, text }) => (
                <div key={title} className="rounded-2xl border border-[#eee5e6] p-6">
                  <h3 className="text-lg font-semibold">{title}</h3>
                  <p className="mt-2 leading-7 text-[#656565]">{text}</p>
                </div>
              ))}
            </div>
          </AnimatedBlock>
        </div>
      </section>

      <section className="site-section site-soft-gradient py-20 md:py-24">
        <div className="site-wrap max-w-[900px]">
          <h2 className="text-center text-2xl font-bold md:text-3xl">
            Pricing questions
          </h2>
          <dl className="mt-10 space-y-4">
            {questions.map(({ q, a }) => (
              <div key={q} className="rounded-2xl border border-[#eee5e6] bg-white p-6">
                <dt className="text-lg font-semibold">{q}</dt>
                <dd className="mt-2 leading-7 text-[#656565]">{a}</dd>
              </div>
            ))}
          </dl>
          <div className="mt-10 text-center">
            <Button asChild className="site-button">
              <Link href="/contact-us">
                Contact us for a quote <ArrowRight className="size-4" />
              </Link>
            </Button>
          </div>
        </div>
      </section>
    </AnimatedPage>
  )
}
