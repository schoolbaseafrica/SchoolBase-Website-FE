import BlogCards from "./_components/blog-cards"
import {
  AnimatedBlock,
  AnimatedList,
  AnimatedListItem,
  AnimatedPage,
} from "../_components/page-animations"
import { pageMetadata } from "@/lib/site"
export const metadata = pageMetadata({
  path: "/resources",
  title: "Guides and articles for school leaders",
  description:
    "Practical guides for school owners and administrators on tracking attendance, sharing results with parents, collecting fees, building timetables and running a digital school.",
})

const Resources = () => {
  return (
    <AnimatedPage className="min-h-screen pt-15">
      <div className="container flex flex-col gap-8">
        <AnimatedList
          className="flex flex-col items-center gap-2.5 text-center"
          stagger={0.12}
          viewportAmount={0.3}
        >
          <AnimatedListItem>
            <h1 className="text-4xl font-bold uppercase sm:text-5xl md:text-6xl">
              SCHOOLBASE RESOURCES
            </h1>
          </AnimatedListItem>
          <AnimatedListItem>
            <h2 className="max-w-[50ch] text-center text-xl font-medium text-[#535353] sm:text-2xl md:text-3xl">
              Learn how to use SchoolBase to power the full student and school lifecycle
              from admissions to graduation.
            </h2>
          </AnimatedListItem>
          <AnimatedListItem>
            <p className="max-w-[45ch] text-center">
              We have all the guides you need to know how to effectively customize
              SchoolBase.
            </p>
          </AnimatedListItem>
        </AnimatedList>

        <AnimatedBlock delay={0.1}>
          <BlogCards />
        </AnimatedBlock>
      </div>
    </AnimatedPage>
  )
}

export default Resources
