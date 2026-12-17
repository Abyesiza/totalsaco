import { redirect } from "next/navigation";
import { ADMIN_HOME_HREF } from "@/lib/data";

export default function AdminIndexPage() {
  redirect(ADMIN_HOME_HREF);
}
