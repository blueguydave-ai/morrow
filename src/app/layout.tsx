import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = { title:"MORROW — Emerging opportunity, examined", description:"A clearer view of emerging crypto projects. Evidence before excitement." };
export default function RootLayout({children}:{children:React.ReactNode}) { return <html lang="en"><body>{children}</body></html>; }
