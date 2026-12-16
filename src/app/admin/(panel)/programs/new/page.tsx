import type { Metadata } from "next";
import { ProgramEditor } from "@/components/admin/program-form";

export const metadata: Metadata = { title: "Nouveau voyage" };

export default function NewProgramPage() {
  return <ProgramEditor program={null} />;
}
