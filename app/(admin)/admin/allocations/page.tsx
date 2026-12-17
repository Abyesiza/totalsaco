import type { Metadata } from "next";
import { AdminLedger } from "@/components/admin/AdminLedger";

export const metadata: Metadata = {
  title: "Allocations",
};

export default function AllocationsPage() {
  return <AdminLedger />;
}
