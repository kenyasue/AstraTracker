import "./style.css";
import "./mobile.css";
export const viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#10141e",
};
export const metadata = {
  title: "AstraTracker • Music Tracker",
  description: "XM pattern editor and Hornet music player",
  icons: { apple: "/astra-180.png" },
  appleWebApp: {
    capable: true,
    title: "AstraTracker",
    statusBarStyle: "black-translucent",
  },
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
