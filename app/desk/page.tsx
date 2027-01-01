import type { Metadata } from "next";
import DeskClient from "@/components/DeskClient";
import "./desk.css";

export const metadata: Metadata = {
  title: "My Desk — Microsoft 365 made simple",
  description: "One big Connect button for Microsoft 365: Outlook email, calendar, Excel, Word, OneDrive and To Do — large text, plain words, works on Windows and Mac.",
  robots: { index: false, follow: false },
  manifest: "/manifest.webmanifest",
  applicationName: "My Desk",
  icons: {
    icon: [
      { url: "/icons/desk-favicon-32.png", sizes: "32x32", type: "image/png" },
      { url: "/icons/desk-192.png", sizes: "192x192", type: "image/png" },
    ],
    apple: [{ url: "/icons/desk-apple-180.png", sizes: "180x180", type: "image/png" }],
  },
};

export default function DeskPage() {
  return <DeskClient />;
}
