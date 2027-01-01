import type { Metadata, Viewport } from "next";
import "@fontsource-variable/figtree/wght.css";
import "./globals.css";
import PwaRegister from "@/components/PwaRegister";

export const metadata: Metadata = {
  title: { default: "My Desk — Microsoft 365 made simple", template: "%s · My Desk" },
  description:
    "One big Connect button for Microsoft 365: Outlook email, calendar, Excel, Word, OneDrive and To Do — large text, plain words, works on Windows and Mac.",
  applicationName: "My Desk",
  manifest: "/manifest.webmanifest",
  appleWebApp: { capable: true, title: "My Desk", statusBarStyle: "default" },
  icons: {
    icon: [
      { url: "/icons/desk-favicon-32.png", sizes: "32x32", type: "image/png" },
      { url: "/icons/desk-192.png", sizes: "192x192", type: "image/png" },
    ],
    apple: [{ url: "/icons/desk-apple-180.png", sizes: "180x180", type: "image/png" }],
  },
};

export const viewport: Viewport = {
  themeColor: "#185abd",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

const installCaptureScript = `(function(){try{window.__deskInstallPrompt=null;window.addEventListener('beforeinstallprompt',function(e){e.preventDefault();window.__deskInstallPrompt=e;window.dispatchEvent(new Event('desk:install-ready'));});}catch(e){}})();`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <script dangerouslySetInnerHTML={{ __html: installCaptureScript }} />
        {children}
        <PwaRegister />
      </body>
    </html>
  );
}
