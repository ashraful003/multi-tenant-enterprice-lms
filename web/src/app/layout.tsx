import type { Metadata } from "next";
import { Inter } from "next/font/google";
import { SessionProvider } from "@/components/providers/SessionProvider";
import { NavigationProgress } from "@/components/providers/NavigationProgress";
import { LocalStoragePurge } from "@/components/providers/LocalStoragePurge";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Proshikhon | Organization Dashboard",
  description:
    "Multi-tenant enterprise LMS — manage employees, departments, learning plans and compliance training.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={inter.variable}>
      <body className="font-sans antialiased">
        <LocalStoragePurge />
        <NavigationProgress />
        <SessionProvider>{children}</SessionProvider>
      </body>
    </html>
  );
}
