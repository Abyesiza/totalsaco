import type { Metadata } from "next";
import { MemberStatement } from "@/components/member/MemberStatement";

export const metadata: Metadata = {
  title: "Statement",
};

export default function StatementsPage() {
  return <MemberStatement />;
}
