import {Planning} from "@/components/sections/OfferPage";
import Link from "next/link";
import Hero from "@/components/sections/Hero";
import { ProcessPipeline, ServicesPinned, TrustMarquee } from "@/components/sections/HomeTop";
import { FinalCTA, WorkShowcase } from "@/components/sections/HomeBottom";
import Testimonials from "@/components/sections/Testimonials";
import { Bento, Founder, Stats, ToolsTeaser } from "@/components/sections/HomeStatic";
import BlogCard, { ThumbWarpFilter } from "@/components/sections/BlogCard";
import { SectionHead } from "@/components/sections/SectionHead";
import InquiryPanel from "@/components/inquiry/InquiryPanel";
import { getPage, getPosts, pageMetadata } from "@/lib/content";
import { JsonLd, personSchema } from "@/lib/schema";
import { liveCases, storeAppCount } from "@/content/work";

const page = getPage("index");

export const metadata = pageMetadata(page.meta, "/");

export default function Home() {
  const latest = [...getPosts()].sort((a, b) => b.datePublished.localeCompare(a.datePublished)).slice(0, 3);
  // only what the carousel shows is sent to the client
  const showcase = liveCases.map((c) => ({ slug: c.slug, short: c.short, tagline: c.tagline, status: c.status, metrics: c.metrics.map((m) => ({ num: m.num, lbl: m.lbl })), shots: c.shots.slice(0, 3).map((s) => ({ src: s.src, alt: s.alt })) }));
  return (
    <>
      <Hero storeApps={storeAppCount} />
      <TrustMarquee />


      <ServicesPinned />
      <WorkShowcase cases={showcase} /><Stats/><ProcessPipeline /><Planning/>
      <section className="section" data-loc="home-form"><div className="wrap"><InquiryPanel /></div></section>

      <Bento />
      <Founder />
      <Testimonials />
      <ToolsTeaser />
      <section className="section" data-loc="blog-teaser">
        <ThumbWarpFilter />
        <div className="wrap">
          <div className="flex flex-wrap items-end justify-between gap-6">
            <SectionHead eyebrow="Latest from the blog" title="From the studio." />
            <Link href="/blog/" className="btn btn-glass" data-cta>All posts →</Link>
          </div>
          <div className="mt-12 grid gap-4 md:grid-cols-3">{latest.map((p, i) => <BlogCard key={p.slug} post={p} i={i} />)}</div>
        </div>
      </section>
      <div className="wrap"><h2 className="h2">Before we start</h2>{[["What should I prepare?","Tell us who will use the product, what they need to do and which deadline matters."],["Can I start with one feature?","Yes. We can scope a single workflow in your existing product and agree tests before implementation."],["Who will I work with?","Het leads discovery and communication. Engineers handle design decisions, development and testing."]].map(([q,a])=><details key={q} className="border-b border-line py-5"><summary className="cursor-pointer">{q}</summary><p className="muted mt-3">{a}</p></details>)}</div><FinalCTA />
      <JsonLd data={[personSchema()]} />
    </>
  );
}
