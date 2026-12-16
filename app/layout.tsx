import type { Metadata } from "next";
import { Noto_Nastaliq_Urdu, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import AppProviders from "@/providers/AppProvider";

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-plus-jakarta-sans",
  display: "swap",
});

const notoNastaliqUrdu = Noto_Nastaliq_Urdu({
  subsets: ["arabic"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-noto-nastaliq-urdu",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Madrasa Management System",
  description: "Madrasa Management Portal",
};

const languageBootstrapScript = `(function(){try{var l=localStorage.getItem("madrasa_lang");if(l==="en"||l==="ur"){document.documentElement.lang=l;document.documentElement.dir=l==="ur"?"rtl":"ltr";}}catch(e){}})();`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ur" dir="rtl" suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{ __html: languageBootstrapScript }}
        />
      </head>
      <body
        className={`${plusJakartaSans.variable} ${notoNastaliqUrdu.variable} antialiased`}
      >
        <AppProviders>{children}</AppProviders>
      </body>
    </html>
  );
}
