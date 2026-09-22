import type { Metadata, Viewport } from "next"
import { Geist, Geist_Mono, Space_Grotesk } from "next/font/google"
import "./globals.css"
import { Toaster } from "@/components/ui/sonner"
import { TooltipProvider } from "@/components/ui/tooltip"
import { Providers } from "@/components/providers"
import { LocaleProvider } from "@/components/i18n-provider"
import { getLocale } from "@/lib/i18n-server"

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] })
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] })
// Display voice: ledger-terminal grotesk for hero figures and headlines only
const display = Space_Grotesk({ variable: "--font-display", subsets: ["latin"], weight: ["500", "600", "700"] })

export const metadata: Metadata = {
  title: "Open Financr",
  description: "Gestión financiera personal y empresarial",
  icons: { icon: "/logo.svg" },
  appleWebApp: { capable: true, title: "Open Financr", statusBarStyle: "black-translucent" },
}

export const viewport: Viewport = {
  themeColor: "#141c1a",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const locale = await getLocale()
  return (
    <html lang={locale} className={`${geistSans.variable} ${geistMono.variable} ${display.variable} h-full antialiased dark`} suppressHydrationWarning>
      <body className="min-h-full flex flex-col">
        <Providers>
          <LocaleProvider locale={locale}>
            <TooltipProvider>
              {children}
            </TooltipProvider>
          </LocaleProvider>
          <Toaster />
        </Providers>
      </body>
    </html>
  )
}
