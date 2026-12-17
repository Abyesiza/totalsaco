import type { NavItem } from "@/types";
import type { CircleMember } from "@/types/members";

export const SIGN_IN_HREF = "/sign-in";

export const ADMIN_HOME_HREF = "/admin/imports";

export const MEMBER_HOME_HREF = "/";

export const navItems: NavItem[] = [
  { label: "Overview", href: "/", icon: "overview" },
  { label: "Statement", href: "/statements", icon: "statements" },
  { label: "Profile", href: "/profile", icon: "profile" },
];

export const userMenuLinks: NavItem[] = [
  { label: "My profile", href: "/profile", icon: "profile" },
  { label: "Statement", href: "/statements", icon: "statements" },
];

export const adminNavItems: NavItem[] = [
  { label: "Statement import", href: "/admin/imports", icon: "upload" },
  { label: "Allocations", href: "/admin/allocations", icon: "statements" },
  { label: "Members", href: "/admin/members", icon: "members" },
];

/** Demo accounts: admin@example.com / admin1234, members use member1234. */
export const seedMembers: CircleMember[] = [
  { id: "seed-admin", memberNo: "0000", name: "Grace Nansubuga", email: "admin@example.com", role: "admin", phones: ["0700 000 001"], aliases: [], passwordHash: "9ac73be5c96adfc1fc782945ce1bde016d1fe668f3def67bdaebc11b213b84a0", passwordSalt: "seed-admin" },
  { id: "seed-1", memberNo: "0001", name: "Banumba Paul", email: "paul.banumba@example.com", role: "member", phones: ["0772 100 201"], aliases: [], passwordHash: "f83bd2f05bfbedb41a0448c8a4fcf92ff4b05d25adf9c75345829eac1c4c39d3", passwordSalt: "seed-member" },
  { id: "seed-2", memberNo: "0002", name: "Wanadi Muhamad", email: "muhamad.wanadi@example.com", role: "member", phones: ["0701 220 330"], aliases: [], passwordHash: "f83bd2f05bfbedb41a0448c8a4fcf92ff4b05d25adf9c75345829eac1c4c39d3", passwordSalt: "seed-member" },
  { id: "seed-3", memberNo: "0003", name: "Nakato Sarah", email: "sarah.nakato@example.com", role: "member", phones: ["+256 783 456 789"], aliases: [], passwordHash: "f83bd2f05bfbedb41a0448c8a4fcf92ff4b05d25adf9c75345829eac1c4c39d3", passwordSalt: "seed-member" },
  { id: "seed-4", memberNo: "0004", name: "Okello James", email: "james.okello@example.com", role: "member", phones: ["0754 998 877"], aliases: [], passwordHash: "f83bd2f05bfbedb41a0448c8a4fcf92ff4b05d25adf9c75345829eac1c4c39d3", passwordSalt: "seed-member" },
  { id: "seed-5", memberNo: "0005", name: "Akello Grace", email: "grace.akello@example.com", role: "member", phones: ["0712 345 678"], aliases: [], passwordHash: "f83bd2f05bfbedb41a0448c8a4fcf92ff4b05d25adf9c75345829eac1c4c39d3", passwordSalt: "seed-member" },
];
