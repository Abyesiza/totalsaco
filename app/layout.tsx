import type { Metadata } from "next";
import { IBM_Plex_Sans } from "next/font/google";
import { MobileNav } from "@/components/layout/MobileNav";
import { Sidebar } from "@/components/layout/Sidebar";
import { member, navItems } from "@/lib/data";
import "./globals.css";

const plexSans = IBM_Plex_Sans({
  variable: "--font-plex-sans",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: {
    default: "SAC Savings",
    template: "%s · SAC Savings",
  },
  description: "Navy and gold theme demo",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${plexSans.variable} h-full antialiased`}>
      <body className="flex min-h-full font-sans">
        <Sidebar items={navItems} member={member} />
        <div className="flex min-w-0 flex-1 flex-col">
          <MobileNav items={navItems} member={member} />
          {children}
        </div>
      </body>
    </html>
  );
}
