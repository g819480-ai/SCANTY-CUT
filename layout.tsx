import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "SCANTY CUT — Online Video Editor",
  description: "A browser-based video editing workspace by SCANTY.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
