import type { Metadata } from "next";
import { Schibsted_Grotesk } from "next/font/google";
import "./globals.css";

const body = Schibsted_Grotesk({
  variable: "--font-body",
  subsets: ["latin"],
});

// A CSP usa um nonce por requisição, então as páginas não podem ser pré-renderizadas.
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "QuickURL",
  description:
    "QuickURL is a URL shortening service that allows you to create short URLs for your links.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={body.variable}>
      <head>
        <link rel="icon" href="/assets/logo/svg/quickurl_icon_bg.svg" />
      </head>
      <body
        className="font-sans antialiased"
      >
        <div aria-hidden="true" className="backdrop">
          <span />
          <span />
          <span />
        </div>
        {children}
      </body>
    </html>
  );
}
