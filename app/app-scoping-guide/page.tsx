import GuidePage from "@/components/sections/GuidePage";
import { getPage, pageMetadata } from "@/lib/content";

const page = getPage("app-scoping-guide");
export const metadata = pageMetadata(page.meta, page.path);

export default function Page() {
  return <GuidePage slug="app-scoping-guide" crumb="App Scoping Guide" />;
}
