import { Inter } from "next/font/google";
import type { Metadata } from "next";
import UniversalProviders from "@/components/UniversalProviders";
import TokenInspectorServer from "@/components/TokenInspectorServer";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: "Auth0 B2C + B2B App",
  description: "Minimalistic B2C and B2B application with Auth0",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const domain = process.env.AUTH0_DOMAIN!;

  return (
    <html lang="en" suppressHydrationWarning>
      <body className={inter.className}>
        <UniversalProviders domain={domain}>
          {children}
          <TokenInspectorServer />
        </UniversalProviders>
      </body>
    </html>
  );
}