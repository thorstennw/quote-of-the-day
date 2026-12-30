import type { Metadata } from "next";
import { Bricolage_Grotesque } from "next/font/google";
import { SessionProvider } from "@/components/SessionProvider";
import { SiteHeader } from "@/components/SiteHeader";
import "./globals.css";

const bricolage = Bricolage_Grotesque({ subsets: ["latin", "latin-ext"], variable: "--font-main" });

export const metadata: Metadata = {
  title: "Quote of the Day",
  description: "Keep the quotes that hold you to your goals, and meet one each time you visit.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={bricolage.variable}>
      <body>
        <SessionProvider>
          <SiteHeader />
          <main>{children}</main>
        </SessionProvider>
      </body>
    </html>
  );
}
