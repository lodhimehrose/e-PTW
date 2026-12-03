import type { Metadata } from "next";
import { Inter, Manrope } from "next/font/google";
import { NoticeBar } from "@/components/notice-bar";
import { GateIntro } from "@/components/gate-intro";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-geist-sans" });
const manrope = Manrope({ subsets: ["latin"], variable: "--font-display", weight: ["500", "600", "700", "800"] });

export const metadata: Metadata = {
  title: "SMA e-Permit Portal",
  description: "Sharjah Maritime Academy contractor permits",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={`${inter.variable} ${manrope.variable} font-sans`}>
        <script
          dangerouslySetInnerHTML={{
            __html: `document.documentElement.classList.remove("dark","midnight");try{localStorage.setItem("sma-theme","light")}catch(e){}try{if(!sessionStorage.getItem("sma-gate-seen")&&!location.pathname.startsWith("/verify")&&!matchMedia("(prefers-reduced-motion: reduce)").matches)document.documentElement.classList.add("gate-on")}catch(e){}`,
          }}
        />
        <GateIntro />
        <NoticeBar />
        {children}
      </body>
    </html>
  );
}
