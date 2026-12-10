import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "For You, My Hopeless Romantic",
  description: "Sebuah kejutan kecil, dibuat dengan banyak cinta."
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="id">
      <body>{children}</body>
    </html>
  );
}
