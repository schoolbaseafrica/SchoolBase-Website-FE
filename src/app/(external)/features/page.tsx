import React from "react"
import { featuresData } from "./_lib/features.data"
import FeatureSection from "./_components/feature-section"
import { ScanFace, Video } from "lucide-react"
import { NewBadge } from "../_components/new-badge"
import {
  AnimatedList,
  AnimatedListItem,
  AnimatedPage,
} from "../_components/page-animations"
import { SITE_URL, jsonLd, pageMetadata } from "@/lib/site"
import FeatureVideos from "./_components/feature-videos"
import {
  marketingVideos,
  VIDEO_DIR,
  VIDEO_UPLOAD_DATE,
  youtubeEmbedUrl,
} from "../_lib/marketing-videos"
export const metadata = pageMetadata({
  path: "/features",
  title: "Features: attendance, results, fees and more",
  description:
    "See what SchoolBase does for your school: NFC card and face attendance, automatic results and report cards, online fee payment, timetables, virtual classes, and portals for parents, teachers and students.",
})

const videoData = {
  "@context": "https://schema.org",
  "@graph": marketingVideos.map((v) => ({
    "@type": "VideoObject",
    "@id": `${SITE_URL}/features#${v.slug}`,
    name: `SchoolBase: ${v.title}`,
    description: v.blurb,
    thumbnailUrl: `${SITE_URL}${VIDEO_DIR}/${v.slug}.jpg`,
    ...(v.youtubeId
      ? {
          embedUrl: youtubeEmbedUrl(v.youtubeId),
          url: `https://www.youtube.com/watch?v=${v.youtubeId}`,
        }
      : { contentUrl: `${SITE_URL}${VIDEO_DIR}/${v.slug}.mp4` }),
    uploadDate: VIDEO_UPLOAD_DATE,
    duration: v.duration,
    inLanguage: "en",
    publisher: { "@id": `${SITE_URL}/#organization` },
  })),
}

const page = () => {
  return (
    <AnimatedPage className="min-h-screen pt-15">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLd(videoData) }}
      />
      <div className="container flex flex-col gap-8">
        <AnimatedList
          className="flex flex-col items-center gap-2.5 text-center"
          stagger={0.12}
          viewportAmount={0.3}
        >
          <AnimatedListItem>
            <h1 className="text-lg font-medium text-[#2d2d2d] uppercase md:text-2xl lg:text-3xl">
              WHY YOU SHOULD USE SCHOOLBASE
            </h1>
          </AnimatedListItem>
          <AnimatedListItem>
            <p className="text-sm text-[#535353] sm:text-lg md:text-xl">
              Our platform powers the full student and school lifecycle from admissions to
              graduation.
            </p>
          </AnimatedListItem>
        </AnimatedList>
        <div className="grid gap-4 pt-10 md:grid-cols-2">
          <section className="site-card p-7">
            <span className="site-icon">
              <ScanFace className="size-5" />
            </span>
            <h2 className="mt-5 flex flex-wrap items-center gap-2 text-xl font-semibold">
              NFC & face attendance <NewBadge />
            </h2>
            <p className="mt-3 leading-7 text-[#666]">
              Take attendance manually, with an NFC tap in the mobile app, or with face
              check-in against an approved student photo.
            </p>
          </section>
          <section className="site-card p-7">
            <span className="site-icon">
              <Video className="size-5" />
            </span>
            <h2 className="mt-5 flex flex-wrap items-center gap-2 text-xl font-semibold">
              Virtual classrooms & meetings <NewBadge />
            </h2>
            <p className="mt-3 leading-7 text-[#666]">
              Teachers can open virtual classrooms for their assigned classes. Admins can
              schedule video meetings for invited school members.
            </p>
          </section>
        </div>
        <FeatureVideos />
        <div className="flex flex-col gap-20 py-10">
          {featuresData.map((data, index) => (
            <FeatureSection
              key={index}
              number={data.number}
              title={data.title}
              description={data.description}
              features={data.listItems}
              imageSrc={data.imageSrc}
              imgWidth={data.imgWidth}
              imgHeight={data.imgHeight}
              isReversed={index % 2 === 1}
            />
          ))}
        </div>
      </div>
    </AnimatedPage>
  )
}

export default page
