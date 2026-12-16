// Admin-only font. Imported by the admin layout only, so the public site never downloads it.
import { Inter } from "next/font/google";

export const inter = Inter({
  subsets: ["latin"],
  variable: "--font-admin",
  display: "swap",
});
