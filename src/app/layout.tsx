import type { Metadata, Viewport } from "next";
import { Figtree, Syne } from "next/font/google";
import { AppNav } from "@/components/AppNav";
import { AuthProvider } from "@/components/AuthProvider";
import { DbProvider } from "@/components/DbProvider";
import { InstallPrompt } from "@/components/InstallPrompt";
import { RegisterSW } from "@/components/RegisterSW";
import "./globals.css";

const syne = Syne({
  variable: "--font-display",
  subsets: ["latin"],
  weight: ["500", "600", "700"],
});

const figtree = Figtree({
  variable: "--font-body",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: "PPL Tracker",
  description: "Track Push-Pull-Legs workouts on phone or desktop",
  applicationName: "PPL Tracker",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "PPL Tracker",
  },
  formatDetection: {
    telephone: false,
  },
  icons: {
    icon: [
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [{ url: "/icons/apple-touch-icon.png", sizes: "180x180" }],
  },
  manifest: "/manifest.webmanifest",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  viewportFit: "cover",
  themeColor: "#1f6f5b",
  colorScheme: "light",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${syne.variable} ${figtree.variable} h-full antialiased`}
    >
      <body className="min-h-dvh flex flex-col font-sans touch-manipulation">
        <DbProvider>
          <AuthProvider>
            <main className="app-main mx-auto w-full max-w-lg flex-1 px-4 pb-[calc(5.5rem+env(safe-area-inset-bottom))] pt-[max(1.25rem,env(safe-area-inset-top))] sm:max-w-xl md:max-w-2xl">
              {children}
            </main>
            <AppNav />
            <InstallPrompt />
            <RegisterSW />
          </AuthProvider>
        </DbProvider>
      </body>
    </html>
  );
}
