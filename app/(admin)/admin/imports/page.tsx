import type { Metadata } from "next";
import { StatementImporter } from "@/components/admin/StatementImporter";

export const metadata: Metadata = {
  title: "Statement import",
};

export default function StatementImportPage() {
  return <StatementImporter />;
}
