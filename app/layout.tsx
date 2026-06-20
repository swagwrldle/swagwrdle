import type { Metadata, Viewport } from "next"
import { Archivo, Bodoni_Moda, Space_Mono } from "next/font/google"
import "./globals.css"

const archivo = Archivo({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "900"],
  variable: "--font-archivo",
  display: "swap",
})

const bodoni = Bodoni_Moda({
  subsets: ["latin"],
  weight: ["400", "500", "700", "900"],
  style: ["normal", "italic"],
  variable: "--font-bodoni",
  display: "swap",
})

const spaceMono = Space_Mono({
  subsets: ["latin"],
  weight: ["400", "700"],
  variable: "--font-mono",
  display: "swap",
})

export const metadata: Metadata = {
  title: "Fashion·dle — the daily fashion archive",
  description:
    "A daily fashion-house guessing game for archive collectors and luxury-fashion obsessives. Six modes, one house a day.",
  manifest: "/manifest.webmanifest",
  icons: { icon: "/icon.svg" },
}

export const viewport: Viewport = {
  themeColor: "#16140E",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" className={`${archivo.variable} ${bodoni.variable} ${spaceMono.variable}`}>
      <body>{children}</body>
    </html>
  )
}
