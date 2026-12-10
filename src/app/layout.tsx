import type { Metadata } from "next";
import { Plus_Jakarta_Sans, JetBrains_Mono } from "next/font/google";
import { MotionProvider } from "@/components/motion/MotionPrimitives";
import { SafarBusProvider } from "@/context/SafarBusContext";
import "./globals.css";

const plusJakarta = Plus_Jakarta_Sans({
  variable: "--font-plus-jakarta",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-jetbrains-mono",
  subsets: ["latin"],
  weight: ["500", "600", "700"],
});

export const metadata: Metadata = {
  title: "SafarBus — Intercity Bus Booking & Live Seat Selection",
  description:
    "24/7 online bus ticket booking across South Salmara-Mankachar, Goalpara, and Guwahati. Clear fares, live seat maps, and instant QR E-Tickets.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${plusJakarta.variable} ${jetbrainsMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-[#F6F5F4] text-[#181326]">
        <MotionProvider>
          <SafarBusProvider>{children}</SafarBusProvider>
        </MotionProvider>
      </body>
    </html>
  );
}
