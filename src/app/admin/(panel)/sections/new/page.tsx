import type { Metadata } from "next";
import { SectionEditor } from "@/components/admin/section-form";

export const metadata: Metadata = { title: "Nouvelle section" };

export default function NewSectionPage() {
  return <SectionEditor section={null} />;
}
