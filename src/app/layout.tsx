import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = { title: "VOXEN LIVE — Oyunun sahnesi burada", description: "Canlı yayınları keşfet, topluluğunu bul ve kendi yayınını başlat." };
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) { return <html lang="tr"><body>{children}</body></html>; }
