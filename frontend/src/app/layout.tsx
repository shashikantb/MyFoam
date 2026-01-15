import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { Providers } from "./providers";
import { HeaderBar } from "./HeaderBar";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
};

export const metadata: Metadata = {
  title: "MyFoam",
  description: "Foam products e-commerce platform",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className={`${inter.variable} bg-[#f5f7fa]`}>
        <Providers>
          <div className="min-h-screen flex flex-col">
            <HeaderBar />
            <main className="flex-1 px-4 py-6 max-w-6xl mx-auto w-full">
              {children}
            </main>
            <footer className="border-t px-4 py-3 text-xs text-neutral-500">
              © {new Date().getFullYear()} MyFoam
            </footer>
          </div>
        </Providers>
      </body>
    </html>
  );
}
