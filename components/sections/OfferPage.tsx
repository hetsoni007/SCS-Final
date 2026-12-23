import Link from "next/link";
import { type Offer, offers } from "@/content/offers";
import { site } from "@/content/site";
import { caseBySlug } from "@/content/work";
import { pricing, usd, delivery } from "@/content/tools";
import { JsonLd, breadcrumbSchema } from "@/lib/schema";
import InquiryPanel from "@/components/inquiry/InquiryPanel";
import WhatsAppLink from "@/components/inquiry/WhatsAppLink";

export function Terms() {
  return (
    <div className="muted mt-6 max-w-[70ch] space-y-4">
      <p>
        Start with a free discovery call. Choose a fixed scope with milestone
        payments after approval, or discuss dedicated engineers based on
        experience and availability.
      </p>
      <p>
        We agree code ownership, handover and third-party licences in the
        proposal. Hosting, API usage, store fees, optional integrations and
        ongoing maintenance are priced separately. Cloud work depends on the
        infrastructure in scope.
      </p>
      <p>
        Delivery estimates start once scope, access and content are ready. App
        store review takes additional time.
      </p>
    </div>
  );
}
export function Planning({ directory = false }: { directory?: boolean }) {
  return (
    <section className="section" id="planning">
      <div className="wrap">
        <p className="eyebrow">Planning your project</p>
        <h2 className="h2 mt-4">Scope, timing and price</h2>
        <dl className="mt-8 divide-y divide-line">
          {(
            [
              [
                "WordPress business site with editable pages",
                pricing.wordpress,
                delivery.wordpress,
              ],
              [
                "Custom web app with one core workflow",
                pricing.web,
                "By scope",
              ],
              [
                "One mobile feature in an existing app",
                pricing.feature,
                delivery.feature,
              ],
              [
                "Lean mobile MVP with one user journey",
                pricing.lean,
                delivery.lean,
              ],
              ["AI MVP with one assisted workflow", pricing.ai, "By scope"],
              ["Standard MVP", 0, delivery.standard],
              ["Advanced app", 0, delivery.advanced],
              ["Enterprise platform", 0, delivery.enterprise],
            ] as const
          ).map(([name, price, time]) => (
            <div
              key={name}
              className="grid gap-2 py-4 md:grid-cols-[2fr_1fr_1fr]"
            >
              <dt>{name}</dt>
              <dd className="text-accent-2">
                {price ? "From " + usd(price) : "Custom quote"}
              </dd>
              <dd>{time}</dd>
            </div>
          ))}
        </dl>
        <Terms />
        {directory ? (
          <nav
            aria-label="Specialist services"
            className="mt-10 grid gap-4 sm:grid-cols-2"
          >
            {offers.map((o) => (
              <Link
                key={o.slug}
                className="text-accent-2 underline"
                href={"/" + o.slug + "/"}
              >
                {o.title} →
              </Link>
            ))}
          </nav>
        ) : (
          <Link className="btn btn-glass mt-8" href="/services/">
            Explore all services
          </Link>
        )}
      </div>
    </section>
  );
}
export default function OfferPage({
  offer: o,
  paid = false,
}: {
  offer: Offer;
  paid?: boolean;
}) {
  const path = "/" + o.slug + "/",
    example = caseBySlug(o.project)!;
  const price =
    o.plan === "custom"
      ? "Custom quotation"
      : "From " +
        usd(pricing[o.plan]) +
        " · " +
        {
          web: "core web workflow",
          lean: "lean mobile MVP",
          wordpress: "WordPress site",
          ai: "AI MVP",
          feature: "individual feature",
        }[o.plan];
  const timing =
    o.plan === "lean" || o.plan === "wordpress" || o.plan === "feature"
      ? delivery[o.plan]
      : "Schedule agreed after discovery";
  return (
    <div
      data-loc={paid ? "campaign" : "service"}
      className="wrap pb-24 pt-[calc(var(--nav-h)+48px)]"
    >
      {!paid && (
        <nav aria-label="Breadcrumb" className="mb-8 text-mid">
          <Link href="/">Home</Link> / <Link href="/services/">Services</Link> /{" "}
          {o.title}
        </nav>
      )}
      <div className="grid items-start gap-12 lg:grid-cols-2">
        <div className="min-w-0">
          <p className="eyebrow">{o.audience}</p>
          <h1 className="h2 mt-5">{o.title}</h1>
          <p className="lead mt-6">{o.problem}</p>
          <p className="muted mt-4">{o.scope}</p>
          <p className="mt-6 text-accent-2">{price}</p>
          <p className="mt-2">{timing}</p>
          <p className="muted mt-5">{o.stack}</p>
          <div className="mt-6">
            <WhatsAppLink className="btn btn-glass" />
          </div>
        </div>
        <InquiryPanel location={paid ? "campaign" : "service"} />
      </div>
      <div className="mt-14 grid gap-12 border-t border-line pt-10 lg:grid-cols-2">
        <div>
          <h2 className="h3">How the work progresses</h2>
          <p className="muted mt-4">
            Het Soni leads discovery and agrees the acceptance criteria with
            you. Engineers demonstrate the first workflow, test exceptions and
            prepare the handover.
          </p>
          <Terms />
        </div>
        <div>
          <p className="eyebrow">From our portfolio · {example.industry}</p>
          <Link
            className="h3 mt-4 block text-accent-2"
            href={"/work/" + o.project + "/"}
          >
            {example.title} →
          </Link>
          <p className="muted mt-4">{example.status}</p>
          <h2 className="h3 mt-10">Questions before you start</h2>
          {[
            [o.question, o.answer],
            [
              "What should I send?",
              "Describe the task, who performs it and what a successful result looks like. Leave out confidential data and passwords.",
            ],
          ].map(([q, a]) => (
            <details key={q} className="mt-4 border-b border-line py-3">
              <summary className="cursor-pointer">{q}</summary>
              <p className="muted mt-3">{a}</p>
            </details>
          ))}
          <Link href="#proposal" className="btn btn-primary mt-8">
            Get My Free Project Estimate
          </Link>
          {!paid && (
            <p className="mt-6">
              Related services ·{" "}
              <Link href="/mvp-development/" className="underline">
                MVP development
              </Link>{" "}
              ·{" "}
              <Link href="/devops-cloud-engineering/" className="underline">
                Cloud engineering
              </Link>
            </p>
          )}
        </div>
      </div>
      {!paid && (
        <JsonLd
          data={[
            {
              "@context": "https://schema.org",
              "@type": "Service",
              name: o.title,
              description: o.scope,
              url: site.url + path,
              provider: { "@id": site.url + "/#org" },
            },
            breadcrumbSchema([
              { name: "Home", path: "/" },
              { name: "Services", path: "/services/" },
              { name: o.title, path },
            ]),
          ]}
        />
      )}
    </div>
  );
}
