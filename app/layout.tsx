import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "MenuAI",
  description: "Restaurant menu creation platform",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="uz" suppressHydrationWarning>
      <body>{children}</body>
    </html>
  );
}
