import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { ThemeProvider } from "next-themes";
import "./globals.css";
import { Toaster } from "@/components/ui/toaster";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "TramFast - Plataforma de Trámites Digitales",
  description: "Gestiona todos tus trámites y documentos en un solo lugar. Actas, constancias, IMSS, Infonavit, streaming y más.",
  keywords: ["TramFast", "Trámites Digitales", "Actas", "IMSS", "Infonavit", "Documentos", "México"],
  authors: [{ name: "TramFast Digital" }],
  icons: {
    icon: "/favicon.ico",
  },
  openGraph: {
    title: "TramFast - Trámites Digitales",
    description: "Tu plataforma #1 de trámites digitales en México",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es" suppressHydrationWarning>
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased bg-background text-foreground`}
      >
        <ThemeProvider
          attribute="class"
          defaultTheme="dark"
          enableSystem
          disableTransitionOnChange
        >
          {children}
          <Toaster />
        </ThemeProvider>
      </body>
    </html>
  );
}
