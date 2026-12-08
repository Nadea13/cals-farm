import type { Metadata, Viewport } from "next";
import { IBM_Plex_Mono, IBM_Plex_Sans_Thai, Plus_Jakarta_Sans, Syne } from "next/font/google";
import "./globals.css";
import { AppShell } from "@/components/layout/AppShell";
import { PwaRegistrar } from "@/components/layout/PwaRegistrar";

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  variable: "--font-jakarta",
});

const plexThai = IBM_Plex_Sans_Thai({
  subsets: ["thai", "latin"],
  weight: ["400", "500", "600"],
  variable: "--font-plex-thai",
});

const plexMono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-plex-mono",
});

const syneBrand = Syne({
  subsets: ["latin"],
  weight: ["500", "600", "700", "800"],
  variable: "--font-brand",
});

export const metadata: Metadata = {
  title: "Cals Farm — Precision AgriTech & Farm Costing OS",
  description:
    "Cals Farm ระบบบริหารจัดการฟาร์มเกษตรยุคใหม่ คำนวณต้นทุน จุดคุ้มทุน คลังปุ๋ย-ยา ค่าแรง เงินเชื่อ ปฏิทินรอบปลูก และเครื่องคิดเลขเกษตรไทย",
  manifest: "/manifest.json",
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: dark)", color: "#090C0A" },
    { media: "(prefers-color-scheme: light)", color: "#F5F7F2" },
  ],
  width: "device-width",
  initialScale: 1,
};

const themeInitScript = `
(function () {
  try {
    var saved = localStorage.getItem("cals-farm-theme");
    var mode = saved === "dark" || saved === "light" ? saved : "dark";
    document.documentElement.dataset.theme = mode;
  } catch (e) {}
})();
`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="th"
      suppressHydrationWarning
      className={`${plusJakarta.variable} ${plexThai.variable} ${plexMono.variable} ${syneBrand.variable}`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body>
        <PwaRegistrar />
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}
