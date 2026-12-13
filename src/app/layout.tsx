import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = { title: "VOXEN LIVE — Oyun topluluğu ve yayıncı merkezi", description: "Gerçek yayınları keşfet, oyuncuları takip et ve yayıncı merkezinden yayın ayarlarını yönet." };
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) { return <html lang="tr"><body>{children}</body></html>; }
