import { marketingVideos, VIDEO_DIR } from "../../_lib/marketing-videos"
import { AnimatedBlock } from "../../_components/page-animations"

// Each film loads only when played; captions for watching with the sound off.
const FeatureVideos = () => (
  <section id="watch" aria-labelledby="watch-heading" className="scroll-mt-28 pt-6">
    <AnimatedBlock className="mx-auto max-w-3xl text-center">
      <p className="site-eyebrow">SEE IT IN ACTION</p>
      <h2 id="watch-heading" className="site-heading mt-4">
        Each part in <span className="text-accent">under a minute</span>
      </h2>
    </AnimatedBlock>
    <div className="mt-10 grid gap-6 md:grid-cols-2">
      {marketingVideos.map((v) => (
        <article key={v.slug} className="site-card overflow-hidden">
          <video
            controls
            preload="none"
            playsInline
            poster={`${VIDEO_DIR}/${v.slug}.jpg`}
            className="aspect-video h-auto w-full bg-[#fff8f8]"
            aria-label={v.title}
          >
            <source src={`${VIDEO_DIR}/${v.slug}.mp4`} type="video/mp4" />
            <track
              kind="captions"
              src={`${VIDEO_DIR}/${v.slug}.vtt`}
              srcLang="en"
              label="English"
            />
          </video>
          <div className="p-6">
            <h3 className="text-lg font-semibold text-[#2d2d2d]">{v.title}</h3>
            <p className="mt-2 leading-7 text-[#666]">{v.blurb}</p>
          </div>
        </article>
      ))}
    </div>
  </section>
)

export default FeatureVideos
