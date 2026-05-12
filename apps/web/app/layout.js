import "./globals.css";

export const metadata = {
  title: "OpenSiteChat",
  description: "Open-source self-hosted AI chat widget for websites."
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}

