import type { Metadata } from "next";
import { MemberProfile } from "@/components/member/MemberProfile";

export const metadata: Metadata = {
  title: "Profile",
};

export default function ProfilePage() {
  return <MemberProfile />;
}
