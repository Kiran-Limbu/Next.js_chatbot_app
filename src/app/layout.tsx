import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { TooltipProvider } from "@/components/ui/tooltip";
import ToastProvider from "@/components/ui/toast-provider";
import "react-toastify/dist/ReactToastify.css";
import "./globals.css";
import Navbar from "../../components/navbar/Navbar";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Lumina | AI chat companion",
  description: "A thoughtful space for questions, ideas, and conversation.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body>
        
        <TooltipProvider>
          <Navbar />
          {children}
          <ToastProvider />
        </TooltipProvider>
      </body>
    </html>
  );
}
