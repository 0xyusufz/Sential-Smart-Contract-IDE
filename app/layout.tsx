import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Sential - Security-First Smart Contract IDE",
  description: "Analyze and secure your Solidity smart contracts",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body className="antialiased">
        {children}
      </body>
    </html>
  );
}
