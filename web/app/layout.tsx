import type { Metadata, Viewport } from "next";
import { Young_Serif, Public_Sans } from "next/font/google";
import "./globals.css";
import Nav from "@/components/Nav";
import Footer from "@/components/Footer";

const display = Young_Serif({ weight: "400", subsets: ["latin"], variable: "--font-display", display: "swap" });
const body = Public_Sans({ subsets: ["latin"], variable: "--font-body", display: "swap" });

export const metadata: Metadata = {
  title: "Broward sargassum forecast",
  description: "Experimental beach-level sargassum forecast for 8 Broward County, FL beaches, scored against FIU Sargassum Watch reports.",
};
export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#031a24" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${display.variable} ${body.variable}`}>
      <body>
        <a className="skip" href="#main">Skip to content</a>
        <Nav />
        <main id="main">{children}</main>
        <Footer />
      </body>
    </html>
  );
}
