import type { Metadata, Viewport } from "next";
import { ViewTransition } from "react";
import localFont from "next/font/local";
import "./globals.css";
import AppProviders from "@/components/providers/AppProviders";
import Nav from "@/components/ui/Nav";
import Footer from "@/components/ui/Footer";
import Chrome from "@/components/ui/Chrome";
import MobileBar from "@/components/ui/MobileBar";
import { site } from "@/content/site";
import { JsonLd, organizationSchema, websiteSchema } from "@/lib/schema";
import { ADS_TAG_ID } from "@/lib/ads";

const display = localFont({src:"../node_modules/@fontsource-variable/space-grotesk/files/space-grotesk-latin-wght-normal.woff2",variable:"--f-display",display:"swap",preload:true});
const body = localFont({src:"../node_modules/@fontsource-variable/inter/files/inter-latin-wght-normal.woff2",variable:"--f-body",display:"swap",preload:true});
const mono = localFont({src:"../node_modules/@fontsource-variable/jetbrains-mono/files/jetbrains-mono-latin-wght-normal.woff2",variable:"--f-mono",display:"swap",preload:false});

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: { default: "React Native & AI App Development Company | Soni Consultancy", template: "%s" },
  description: site.description,
  robots: { index: true, follow: true, "max-image-preview": "large" },
  openGraph: { siteName: site.name, type: "website" },
  twitter: { card: "summary_large_image" },
  icons: { icon: [{ url: "/favicon.svg", type: "image/svg+xml" }, { url: "/favicon.ico", sizes: "48x48" }] },
  alternates: { types: { "application/rss+xml": "/blog/rss.xml" } },
  verification: { google: "-EHgNS5_QI6acSrvKxMND0pMtFpbAC6SAm4x_Q-nB0Q" },
};
export const viewport: Viewport = { themeColor: site.themeColor, width: "device-width", initialScale: 1 };

/**
 * Runs before paint: theme, motion preference, a `js` flag so reveals never hide content without JS, and the
 * first-visit intro flag (wide screens only, never with reduced motion or data saver) that shows the intro cover.
 */
const boot = `(function(){var d=document.documentElement;try{var t=localStorage.getItem('scs-theme'),m=localStorage.getItem('scs-motion');d.dataset.theme=t==='light'?'light':'dark';d.dataset.motion=m||(matchMedia('(prefers-reduced-motion: reduce)').matches?'reduce':'full');d.classList.add('js')}catch(e){d.dataset.theme='dark'}})();`;

// Google Tag Manager with Consent Mode: the container loads for every visitor, with storage denied until the
// visitor accepts analytics cookies (a returning visitor's stored choice is applied at once). Ad storage stays
// denied: the banner only asks about analytics. lib/prefs.ts sends the update when the choice changes.
const GTM_ID = process.env.NEXT_PUBLIC_GTM_ID;
// Google Ads tag (conversion tracking), loaded inside the same hostname and Consent Mode guard as GTM below.
const ADS_ID = ADS_TAG_ID;
// The whole boot is skipped off the production hostname, so previews and localhost send nothing.
const gtmHost = new URL(site.url).hostname.replace(/\./g, "\\.");
const gtmBoot = GTM_ID
  ? `if(/^(www\\.)?${gtmHost}$/.test(location.hostname)){window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}window.gtag=gtag;(function(){var a='denied';try{if(localStorage.getItem('scs-consent')==='granted')a='granted'}catch(e){}gtag('consent','default',{ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied',analytics_storage:a})})();(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src='https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);})(window,document,'script','dataLayer','${GTM_ID}');(function(){var s=document.createElement('script');s.async=true;s.src='https://www.googletagmanager.com/gtag/js?id=${ADS_ID}';document.head.appendChild(s);gtag('js',new Date());gtag('config','${ADS_ID}')})();}`
  : "";

// Meta Pixel in <head> on the production hostname only. It runs in Meta's consent mode: the base code loads for every
// visitor (so the pixel is detectable), but with consent revoked it sends no events and sets no cookies until the visitor
// accepts analytics cookies (lib/prefs.ts then grants it and records the page view). A returning visitor's choice applies at once.
const prodHostPattern = new URL(site.url).hostname.replace(/\./g, "\\.");
const metaBoot = `if(/^(www\\.)?${prodHostPattern}$/.test(location.hostname)){!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');var c='revoke';try{if(localStorage.getItem('scs-consent')==='granted')c='grant'}catch(e){}fbq('consent',c);fbq('init','${site.metaPixelId}');fbq('track','PageView');}`;

// Load measurement providers only after an affirmative choice.
function onConsent(code:string) {
  return "(function(){var started=false;function start(){if(started)return;started=true;"+code+"}"+
    "window.addEventListener('scs-analytics-granted',start);try{if(localStorage.getItem('scs-consent')==='granted')start()}catch(e){}})();";
}

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" data-theme="dark" className={`${display.variable} ${body.variable} ${mono.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: boot }} />
        {gtmBoot && <script dangerouslySetInnerHTML={{ __html: onConsent(gtmBoot) }} />}
        <script dangerouslySetInnerHTML={{ __html: onConsent(metaBoot) }} />
      </head>
      <body>
        {/* first-visit intro cover: shown by the boot script's data-intro flag, animated by ui/Preloader */}
        <div className="intro-cover" aria-hidden><span className="intro-mark">SCS</span></div>
        <a href="#main" className="skip-link">Skip to content</a>
        <div className="scroll-progress" aria-hidden />
        <div className="bg-fluid" aria-hidden />
        <div className="grid-lines" aria-hidden />
        <div className="grain" aria-hidden />
        <AppProviders>
          <Nav />
          <main id="main" tabIndex={-1} className="outline-none"><ViewTransition default="page">{children}</ViewTransition></main>
          <Footer />
          <MobileBar />
          <Chrome />
        </AppProviders>
        <JsonLd data={[organizationSchema(), websiteSchema()]} />
      </body>
    </html>
  );
}
