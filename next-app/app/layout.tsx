import type { Metadata } from "next";
import { Fraunces, Plus_Jakarta_Sans, Geist_Mono } from "next/font/google";

import "./globals.css";
import { ThemeProvider } from "@/components/theme-provider";
import { MotionProvider } from "@/components/MotionProvider";
import { cn } from "@/lib/utils";
import Header from "@/components/Header";
import HeaderWrapper from "@/components/HeaderWrapper";
import { Toaster } from "react-hot-toast";

export const metadata: Metadata = {
  title: "French with Sylvie",
  description: "French with Sylvie Portal",
  icons: {
    icon: "/logo.jpg",
    apple: "/logo.jpg",
  },
};

const fraunces = Fraunces({
  subsets: ["latin", "latin-ext"],
  weight: ["500", "600", "700"],
  variable: "--font-display",
});

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ["latin", "latin-ext"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-sans",
});

const fontMono = Geist_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
});

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={cn(
        "antialiased",
        fraunces.variable,
        plusJakartaSans.variable,
        fontMono.variable,
        "font-sans"
      )}
    >
      <body suppressHydrationWarning className="min-h-screen bg-background text-foreground">
        <ThemeProvider>
          <MotionProvider>
            <HeaderWrapper>
              <Header />
            </HeaderWrapper>
            {children}
            <Toaster
              position="bottom-right"
              toastOptions={{
                style: {
                  background: "var(--glass-popover-bg)",
                  backdropFilter: "blur(16px)",
                  color: "var(--card-foreground)",
                  border: "1px solid var(--border)",
                  borderRadius: "0.875rem",
                  boxShadow: "var(--shadow-warm-md)",
                },
              }}
            />
          </MotionProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
