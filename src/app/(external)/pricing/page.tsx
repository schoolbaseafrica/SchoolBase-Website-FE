import Link from "next/link"
import { ArrowRight, Check } from "lucide-react"
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion"
import { Button } from "@/components/ui/button"
import { SectionWave } from "@/components/section-wave"
import { AnimatedBlock, AnimatedPage } from "../_components/page-animations"
import { jsonLd, pageMetadata } from "@/lib/site"

export const metadata = pageMetadata({
  path: "/pricing",
  title: "Pricing: based on your number of classes",
  description:
    "Pay for the school you have. SchoolBase is priced by your number of classes, so a small school pays less than a large one and every school can afford it. Contact us for your school's price.",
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
    title: "Your number of classes",
    text: "A school with fewer classes pays less than one with many, so every school can afford SchoolBase.",
  },
  {
    title: "Optional extras you switch on",
    text: "Some features, such as the AI assistant for teachers, are extras. They stay off unless your school chooses them.",
  },
]

const questions = [
  {
    q: "How much does SchoolBase cost?",
    a: "It depends on your number of classes. A school with fewer classes pays less than one with many, so every school can afford SchoolBase. Contact us and we will send you your school's price.",
  },
  {
    q: "What do you need from us for a price?",
    a: "Your number of classes, the sections you run (for example nursery, primary and secondary), and any optional extras you want. Send us these and we will send you your school's price.",
  },
  {
    q: "Can a small school afford SchoolBase?",
    a: "Yes. The price follows your number of classes, so a small school pays less than a large one.",
  },
  {
    q: "Are there optional extras?",
    a: "Yes. Some features, such as the AI assistant that drafts report-card remarks and lesson notes for teachers, are optional. They stay off unless your school chooses to switch them on.",
  },
  {
    q: "Could we ever lose our records?",
    a: "No. Your records are always yours. If a payment is late, only paid features pause until it is made. Nothing is locked away or deleted.",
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
            <strong className="text-[#252525]">Pay for the school you have.</strong> Your
            price is based on your number of classes, so a small school pays less than a
            large one, and every school can afford SchoolBase.
          </p>
          <div className="mt-9 flex justify-center">
            <Button asChild className="site-button">
              <Link href="/contact-us">
                Get your school&apos;s price <ArrowRight className="size-4" />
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
          <Accordion
            type="single"
            collapsible
            defaultValue="item-0"
            className="mt-10 w-full space-y-4"
          >
            {questions.map(({ q, a }, i) => (
              <AccordionItem
                key={q}
                value={`item-${i}`}
                className="rounded-2xl border border-[#eee5e6] bg-white px-6 py-2 last:border-b"
              >
                <AccordionTrigger className="py-3 text-left text-lg font-semibold text-[#2d2d2d] hover:no-underline">
                  {q}
                </AccordionTrigger>
                <AccordionContent className="leading-7 text-[#656565]">
                  {a}
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
          <div className="mt-10 text-center">
            <Button asChild className="site-button">
              <Link href="/contact-us">
                Get your school&apos;s price <ArrowRight className="size-4" />
              </Link>
            </Button>
          </div>
        </div>
      </section>
    </AnimatedPage>
  )
}
