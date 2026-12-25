import type { Metadata } from 'next'
import { Rethink_Sans } from 'next/font/google'
import './globals.css'

const rethink = Rethink_Sans({ subsets: ["latin"], variable: "--font-rethink", display: "swap" });

const title = "Vignesh Kumar U, ML engineering and MLOps";
const description =
  "AI and data science graduate in Bengaluru. Data pipelines, model validation and drift monitoring, with the test results shown. First author of two IEEE papers.";

export const metadata: Metadata = {
  metadataBase: new URL('https://vignesh-kumar-u.netlify.app'),
  title,
  description,
  icons: {
    icon: { url: '/icon.svg', type: 'image/svg+xml' },
    apple: '/apple-icon.png',
  },
  openGraph: { title, description, siteName: 'Vignesh Kumar U', type: 'website' },
  twitter: { card: 'summary_large_image', title, description },
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en" className={rethink.variable}>
      <body>
        {children}
      </body>
    </html>
  )
}

