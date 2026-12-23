import { campaigns } from "@/content/offers";
import OfferPage from "@/components/sections/OfferPage";
import { site } from "@/content/site";
export const dynamicParams = false;
export const generateStaticParams = () =>
  campaigns.map((o) => ({ offer: o.slug }));
type Props = { params: Promise<{ offer: string }> };
export async function generateMetadata({ params }: Props) {
  const { offer } = await params;
  const o = campaigns.find((x) => x.slug === offer)!;
  return {
    title: o.title + " | Free project estimate",
    description: o.problem + " " + o.scope,
    robots: { index: false, follow: true },
    alternates: { canonical: site.url + "/campaign/" + offer + "/" },
  };
}
export default async function Campaign({ params }: Props) {
  const { offer } = await params;
  return <OfferPage paid offer={campaigns.find((x) => x.slug === offer)!} />;
}
