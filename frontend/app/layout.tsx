import type { Metadata } from "next";
import { AuthProvider } from "@/contexts";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "StayEase — A Stay to Remember",
    template: "%s | StayEase",
  },
  description:
    "StayEase is a boutique hotel management and reservation platform crafted for serene hospitality and streamlined operations.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-background text-foreground antialiased">
        <AuthProvider>{children}</AuthProvider>
      </body>
    </html>
  );
}
