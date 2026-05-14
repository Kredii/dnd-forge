import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "D&D Forge",
  description: "Homebrew character sheet builder",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="sk">
      <body>{children}</body>
    </html>
  );
}