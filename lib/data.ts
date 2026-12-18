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
const MEMBER_PASSWORD = { passwordHash: "f83bd2f05bfbedb41a0448c8a4fcf92ff4b05d25adf9c75345829eac1c4c39d3", passwordSalt: "seed-member" };

function member(memberNo: string, name: string, email: string, phones: string[] = []): CircleMember {
  return { id: `seed-${Number(memberNo)}`, memberNo, name, email, role: "member", phones, aliases: [], ...MEMBER_PASSWORD };
}

/**
 * Starting member list. A browser with no saved members starts from it; when this list changes, `SEED_VERSION`
 * is bumped so browsers that already have members also get any new entries.
 */
export const SEED_VERSION = 2;

export const seedMembers: CircleMember[] = [
  { id: "seed-admin", memberNo: "0000", name: "Grace Nansubuga", email: "admin@example.com", role: "admin", phones: ["0700 000 001"], aliases: [], passwordHash: "9ac73be5c96adfc1fc782945ce1bde016d1fe668f3def67bdaebc11b213b84a0", passwordSalt: "seed-admin" },
  member("0001", "Banumba Paul", "paul.banumba@example.com", ["0772 100 201"]),
  member("0002", "Wanadi Muhamad", "muhamad.wanadi@example.com", ["0701 220 330"]),
  member("0003", "Nakato Sarah", "sarah.nakato@example.com", ["+256 783 456 789"]),
  member("0004", "Okello James", "james.okello@example.com", ["0754 998 877"]),
  member("0005", "Akello Grace", "grace.akello@example.com", ["0712 345 678"]),
  member("0006", "AKWIR REBECCA PATRICIA", "patricia@example.com"),
  member("0007", "CHRISTINE NAMITALA", "christine@example.com"),
  member("0008", "SHARON KEMIGISHA", "sharon@example.com"),
  member("0009", "LYDIA OFUMBI", "lydia@example.com"),
  member("0010", "RONALD PULLE", "pule@example.com"),
  member("0011", "COLLINS OYUKUTU OPIO", "opio@example.com"),
  member("0012", "KEMIGISHA SHEBA BYAMUGISHA", "sheba@example.com"),
  member("0013", "BRENDA AMANDA", "brenda@example.com"),
  member("0014", "ABUBAKER MUKASA", "mukasa@example.com"),
  member("0015", "KYATEREKERA DERRICK", "derrick@example.com"),
  member("0016", "ISABIRYE DANIEL", "daniel@example.com"),
  member("0017", "TWESIGYE RITAH", "ritah@example.com"),
  member("0018", "AHEBWA JULIAN", "julian@example.com"),
  member("0019", "ANITA KAYONGO", "anita@example.com"),
  member("0020", "KAKUBA JACQUELINE NAMUGERE", "kakuba@example.com"),
  member("0021", "CAROL KATUNGI", "carol@example.com"),
  member("0022", "MWESIGWA VINCENT ATEENYI", "vincent@example.com"),
  member("0023", "Ignatius Okoroi", "okoroi@example.com"),
  member("0024", "MARK FRANCIS OLWENY", "mark@example.com"),
  member("0025", "WILBERFORCE WALIGGO", "waliggo@example.com"),
  member("0026", "NSUBUGA RONALD", "ronald@example.com"),
  member("0027", "SAMUEL MUTEBI", "samuel@example.com"),
  member("0028", "ZAKIAH ONZIRU", "zakiah@example.com"),
  member("0029", "COLLINS OYU", "oyu@example.com"),
  member("0030", "MAUREEN KITYO NAKAYIWA", "kityo@example.com"),
  member("0031", "NYAFONO LOIS ANGEL", "lois@example.com"),
  member("0032", "MUYIMBA JOSEPHINE", "josephine@example.com"),
  member("0033", "MARY LEAH KADONDI", "kadondi@example.com"),
];
