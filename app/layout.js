import { Archivo, Michroma } from 'next/font/google'
import localFont from 'next/font/local'
import { Analytics } from '@vercel/analytics/next'
import { SITE_URL } from '@/lib/siteConfig'
import profile from '@/data/profile.json'
import './globals.css'

const michroma = Michroma({
  subsets: ['latin'],
  weight: '400',
  variable: '--font-michroma',
  display: 'swap',
})

const archivo = Archivo({
  subsets: ['latin'],
  axes: ['wdth'],
  variable: '--font-archivo',
  display: 'swap',
})

const instrumentSerif = localFont({
  src: [
    { path: './fonts/instrument-serif-normal.woff2', weight: '400', style: 'normal' },
    { path: './fonts/instrument-serif-italic.woff2', weight: '400', style: 'italic' },
  ],
  variable: '--font-instrument-serif',
  display: 'swap',
})

const spaceGrotesk = localFont({
  src: './fonts/space-grotesk-normal.woff2',
  weight: '400 700',
  variable: '--font-space-grotesk',
  display: 'swap',
})

const geistMono = localFont({
  src: './fonts/geist-mono-normal.woff2',
  weight: '400 600',
  variable: '--font-geist-mono',
  display: 'swap',
})

const description = profile.description

export const metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: `${profile.name.full} | ${profile.roles.short}`,
    template: `%s | ${profile.name.full}`,
  },
  description,
  keywords: [
    profile.name.full,
    'ML & Data Analytics Engineer',
    'Recommender Systems',
    'A/B Experimentation',
    'MLOps',
    'Edge AI',
    'Kubernetes Inference',
    'Feature Store',
    'Reinforcement Learning',
    'Bengaluru',
  ],
  authors: [{ name: profile.name.full, url: SITE_URL }],
  creator: profile.name.full,
  openGraph: {
    type: 'website',
    locale: 'en_IN',
    url: SITE_URL,
    siteName: profile.name.full,
    title: `${profile.name.full} | ${profile.roles.short}`,
    description,
  },
  twitter: {
    card: 'summary_large_image',
    title: `${profile.name.full} | ${profile.roles.short}`,
    description,
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
  alternates: {
    canonical: SITE_URL,
  },
  icons: {
    icon: [
      { url: '/favicons/favicon-16x16.png', sizes: '16x16', type: 'image/png' },
      { url: '/favicons/favicon-32x32.png', sizes: '32x32', type: 'image/png' },
      { url: '/favicons/favicon-48x48.png', sizes: '48x48', type: 'image/png' },
      { url: '/favicons/favicon.ico', sizes: 'any' },
    ],
    apple: [
      { url: '/favicons/apple-touch-icon.png' },
      { url: '/favicons/apple-touch-icon-180x180.png', sizes: '180x180', type: 'image/png' },
    ],
    other: [
      { rel: 'icon', url: '/favicons/android-chrome-192x192.png', sizes: '192x192', type: 'image/png' },
      { rel: 'icon', url: '/favicons/android-chrome-512x512.png', sizes: '512x512', type: 'image/png' },
    ],
  },
  manifest: '/favicons/manifest.webmanifest',
}

export default function RootLayout({ children }) {
  return (
    <html
      lang="en"
      className={`${michroma.variable} ${archivo.variable} ${instrumentSerif.variable} ${spaceGrotesk.variable} ${geistMono.variable}`}
    >
      <head>
        <link rel="preload" as="image" type="image/webp" href="/assets/fall-front.webp" />
        <link rel="preload" as="image" type="image/webp" href="/assets/fall-side.webp" />
        <link rel="preload" as="image" type="image/webp" href="/assets/fall-back.webp" />
        <link rel="preload" as="image" type="image/webp" href="/assets/fall-clay.webp" />
      </head>
      <body suppressHydrationWarning>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              '@context': 'https://schema.org',
              '@type': 'Person',
              name: profile.name.full,
              url: SITE_URL,
              email: profile.email,
              jobTitle: profile.roles.short,
              sameAs: profile.socials.filter((s) => s.href.startsWith('http')).map((s) => s.href),
            }),
          }}
        />
        {children}
        <Analytics />
      </body>
    </html>
  )
}
