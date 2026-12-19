import GuidePage from "@/components/sections/GuidePage";
import { getPage, pageMetadata } from "@/lib/content";

const page = getPage("app-budget-template");
export const metadata = pageMetadata(page.meta, page.path);

export default function Page() {
  return <GuidePage slug="app-budget-template" crumb="App Budget Template"
    asset={{ file: "/assets/app-budget-template.xlsx", label: "Download the spreadsheet (XLSX)", message: "Downloaded app budget & cost breakdown template", ready: "✓ Your template is ready." }} />;
}
