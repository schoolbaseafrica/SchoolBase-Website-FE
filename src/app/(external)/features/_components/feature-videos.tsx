import { marketingVideos } from "../../_lib/marketing-videos"
import { AnimatedBlock } from "../../_components/page-animations"
import FilmStrip from "../../_components/film-strip"

// Small covers in one row; each film opens in a pop-up and loads only then (see FilmStrip).
const FeatureVideos = () => (
  <section id="watch" aria-labelledby="watch-heading" className="scroll-mt-28 pt-6">
    <AnimatedBlock className="mx-auto max-w-3xl text-center">
      <p className="site-eyebrow">SEE IT IN ACTION</p>
      <h2 id="watch-heading" className="site-heading mt-4">
        Each part in <span className="text-accent">under a minute</span>
      </h2>
    </AnimatedBlock>
    <div className="mt-10">
      <FilmStrip films={marketingVideos} />
    </div>
  </section>
)

export default FeatureVideos
