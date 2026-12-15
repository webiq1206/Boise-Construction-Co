import { ApprovedShell } from "@/components/approved/ApprovedShell";
import { JsonLd } from "@/components/seo/JsonLd";
import {withBrandPageMetadata} from '@/lib/brand-page-metadata';
import { generateLocalBusinessSchema } from "@/lib/schema";
import type { Metadata, Viewport } from 'next'
import localFont from 'next/font/local'
import { Navigation, SiteActionBar } from '@/components/Navigation'
import { SkipLink } from '@/components/family/SkipLink'
// The brand accent as --color-accent on the root, so page-content family buttons carry it too.
import { brandStyle } from '@/components/family/brandStyle'
import { ConditionalFooter } from '@/components/ConditionalFooter'
import { Footer } from '@/components/Footer'
import { DeferredToaster } from '@/components/ui/deferred-toaster'
import { Providers } from '@/components/Providers'
import { ScrollToTop } from '@/components/ScrollToTop'
import { SITE_TAGLINE } from '@/shared/siteContent'
import { SITE_CONFIG } from '@/shared/siteConfig'
import { GoogleAnalytics } from '@/components/GoogleAnalytics'
import { LeadAttribution } from '@/components/LeadAttribution'
import { consentBootstrap } from '@/lib/consentBootstrap'
import { Suspense } from 'react'
import { MetaPixel } from '@/components/MetaPixel'
import { MicrosoftClarity } from '@/components/MicrosoftClarity'
import { clarityFormMaskScript } from '@/lib/clarityFormMask'
import Script from 'next/script'
import { ConversionTracking } from '@/components/ConversionTracking'
import { AssistantWidget } from '@/components/assistant/AssistantWidget'
import './globals.css'
// The shared P5 family editorial layer. Imported after globals so it can build
// on the site's tokens; identical file in all four brand repositories.
import './family.css'
import './approved-family.css'
import './approved-system.css'
import './approved-interiors.css'
import './audit-accessibility.css'
import './design-v2-compliance.css'
import './design-refresh.css'
import './family-redesign.css'
import './contractor-registration.css'
// Shared P5 Home Co family tokens and chrome (header, menu, bar, footer, hero),
// synced byte-identical across the family; brand values come from lib/familyBrand.ts.
import '@/styles/family-tokens.css'
import '@/styles/family-chrome.css'
import './family-adoption.css'
// Interior page refinement (19 November 2026): landing, article and guide layouts.
import './interior-refinement.css'
import "./project-cover.css";
import "@/components/studio/project-studio.css";
import "@/components/studio/unified.css";
import "./mobile-reading.css";

// P5 family typefaces, self-hosted. These are the same two files P5 Home Co
// serves (Manrope and Cormorant Garamond, both variable-weight, both SIL Open
// Font License), so all five sites render identical glyphs.
const manrope = localFont({
  src: '../public/fonts/manrope-variable.woff2',
  weight: '200 800',
  variable: '--font-manrope',
  display: 'swap',
})

// Cormorant Garamond carries every serif moment - headings, the italic accent
// word, display numerals, pull quotes - as it does on P5. The wordmark and seal
// artwork remain set in Libre Baskerville; the marks and the live type share a
// register rather than a face, which is the same relationship P5 has.
const cormorant = localFont({
  src: '../public/fonts/cormorant-garamond-variable.woff2',
  weight: '300 700',
  variable: '--font-cormorant',
  display: 'swap',
})

export const metadata: Metadata = withBrandPageMetadata(({
  title: {
    /*
     * Leads with the primary commercial term rather than the brand. Ahrefs
     * (US, 2026-08): "custom home builder boise" ~150/mo and low difficulty is
     * the strongest buy-intent phrase for what the company does, and it was
     * absent from the homepage title, which led with "Treasure Valley Home
     * Builder". "Treasure Valley" still carries the 200/mo regional term through
     * the description, the service title, and every location page, so nothing is
     * lost by putting Boise + the service first here. 58 chars incl. the brand.
     */
    default: `Custom Home Builder in Boise, Idaho | ${SITE_CONFIG.name}`,
    template: `%s | ${SITE_CONFIG.name}`,
  },
  description: `Custom home builder in Boise and the Treasure Valley: custom and semi-custom homes, design-build and builds on your own lot, with a line-item budget first.`,
  manifest: '/site.webmanifest',
  // Feed discovery for readers, aggregators, and AI/answer-engine crawlers.
  alternates: {
    types: {
      'application/rss+xml': [
        { url: '/feed.xml', title: `${SITE_CONFIG.name} | Home Building Guides and Insights` },
      ],
    },
  },
  authors: [{ name: SITE_CONFIG.name }],
  creator: SITE_CONFIG.name,
  /*
   * Bing Webmaster Tools site verification.
   *
   * Kept here rather than as a one-off file in public/ so it travels with the
   * rest of the head metadata and survives a rebuild. Bing re-checks this tag
   * periodically, not just once: removing it after verification succeeds
   * un-verifies the site, which is why it is a permanent part of the layout
   * rather than something to clean up later.
   */
  /*
   * Search engine site verification.
   *
   * Both live here rather than as loose files in public/ so they travel with
   * the head metadata and survive rebuilds. Both engines RE-CHECK their tag
   * periodically, not just once, so removing either un-verifies the site -
   * these are permanent, not scaffolding.
   *
   * Google's own recommendation is to verify via the Analytics snippet, and
   * that was tried first. It FAILS here, and the failure is correct: the
   * verifier requires the gtag snippet inside <head> of the served HTML,
   * while components/GoogleAnalytics.tsx loads it with next/script
   * strategy="lazyOnload" specifically to keep ~150KB off the mobile critical
   * path. Moving it into <head> would trade a real Speed Index / LCP win for
   * a one-off verification convenience, so the meta tag is used instead and
   * the loading strategy is left alone.
   */
  verification: {
    google: 'KraqWG0Ul9yeBBH4NNL2UGMhkKK7-b-tYo9uvs4DT9I',
    other: { 'msvalidate.01': '3AE4F733FD62C188FB58F0DD6F2C8D23' },
  },
  metadataBase: new URL(SITE_CONFIG.siteUrl),
  // Favicon set built from the approved small-size brand icon (ochre field, the
  // script "C" initial), the mark the brand kit specifies for favicons and app
  // icons, since the seal's arc text stops reading below ~160px.
  icons: {
    icon: [
      { url: '/favicon.svg', type: 'image/svg+xml' },
      { url: '/favicon-32.png', sizes: '32x32', type: 'image/png' },
      { url: '/favicon-16.png', sizes: '16x16', type: 'image/png' },
      { url: '/favicon.ico', sizes: 'any' },
    ],
    apple: [{ url: '/icons/apple-touch-icon.png', sizes: '180x180', type: 'image/png' }],
  },
  openGraph: {
    type: 'website',
    locale: 'en_US',
    url: '/',
    siteName: SITE_CONFIG.name,
    title: `${SITE_CONFIG.name} | Treasure Valley Home Builder`,
    description: `${SITE_TAGLINE}. Custom homes, semi-custom homes, build-on-your-lot, and design-build across the Treasure Valley.`,
    images: [{ url: '/images/og-default.png', width: 1200, height: 630, alt: SITE_CONFIG.name }],
  },
  twitter: {
    card: 'summary_large_image',
    title: `${SITE_CONFIG.name} | Treasure Valley Home Builder`,
    description: `${SITE_TAGLINE}. Design-build home building for Boise and the Treasure Valley.`,
    images: ['/images/og-default.png'],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
}), "__layout__")

export const viewport: Viewport = {
  themeColor: '#383837',
  colorScheme: 'dark',
  width: 'device-width',
  initialScale: 1,
  // Required for env(safe-area-inset-*) to resolve on notched devices, so
  // sticky bottom bars clear the iPhone home indicator.
  viewportFit: 'cover',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" className={`dark ${manrope.variable} ${cormorant.variable}`} style={{ colorScheme: 'dark', ...brandStyle() }} suppressHydrationWarning>
      <head suppressHydrationWarning>
        <script id="p5-consent" dangerouslySetInnerHTML={{__html:consentBootstrap()}} />
        <script
          dangerouslySetInnerHTML={{
            __html: `document.documentElement.classList.add('js')`,
          }}
        />
      </head>
      <body className="min-h-screen bg-background font-sans antialiased">
        <JsonLd data={generateLocalBusinessSchema()} />
        <noscript>
          <style>{`.reveal-init{opacity:1!important;transform:none!important}`}</style>
        </noscript>
        <Providers>
          <Suspense fallback={null}><LeadAttribution /></Suspense>
          <ScrollToTop />
          <SkipLink />
          <ApprovedShell><div className="flex flex-col min-h-screen">
            <Navigation />
            <main id="main-content" tabIndex={-1} className="flex-1 outline-none">
              {children}
            </main>
            <ConditionalFooter footer={<Footer />} />
            <SiteActionBar />
          </div></ApprovedShell>
          <DeferredToaster />
          <AssistantWidget />
        </Providers>
        <GoogleAnalytics />
        <MetaPixel />
        <Script
          id="clarity-form-mask"
          strategy="beforeInteractive"
          dangerouslySetInnerHTML={{ __html: clarityFormMaskScript }}
        />
        <MicrosoftClarity />
        <ConversionTracking />
      </body>
    </html>
  )
}
