import GuidePage from "@/components/sections/GuidePage";
import { getPage, pageMetadata } from "@/lib/content";

const page = getPage("app-audit-checklist");
export const metadata = pageMetadata(page.meta, page.path);

export default function Page() {
  return <GuidePage slug="app-audit-checklist" crumb="Mobile App Audit Checklist"
    asset={{ file: "/assets/mobile-app-audit-checklist.pdf", label: "Download the checklist (PDF)", message: "Downloaded mobile app audit & security checklist", ready: "✓ Your checklist is ready." }} />;
}
