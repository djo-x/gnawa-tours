// Public site fonts. The admin keeps its own (see admin-fonts.ts) so visitors never download them.
import { Albert_Sans, Marcellus } from "next/font/google";

export const marcellus = Marcellus({
  subsets: ["latin"],
  weight: "400",
  variable: "--font-marcellus",
  display: "swap",
});

export const albertSans = Albert_Sans({
  subsets: ["latin"],
  variable: "--font-albert",
  display: "swap",
});
