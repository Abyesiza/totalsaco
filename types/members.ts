export type UserRole = "member" | "admin";

export interface CircleMember {
  id: string;
  /** Assigned automatically; shown for reference only. */
  memberNo: string;
  name: string;
  /** Sign-in identifier, stored lower-case. */
  email: string;
  role: UserRole;
  /** Any format: 0772123456, +256 772 123 456, 256772123456. */
  phones: string[];
  /** Description text learned from admin owner choices on statement imports. Not edited by hand. */
  aliases: string[];
  /** SHA-256 of `${passwordSalt}:${password}`; empty when no password is set yet. */
  passwordHash: string;
  passwordSalt: string;
}

export type MatchMethod = "phone" | "alias" | "name" | "partial-name";

export type MatchConfidence = "high" | "medium";

export interface MemberCandidate {
  memberId: string;
  memberNo: string;
  name: string;
  method: MatchMethod;
  confidence: MatchConfidence;
  /** The description text that produced the match. */
  matchedText: string;
  score: number;
}

export type OwnerMatch =
  | ({ kind: "member" } & MemberCandidate)
  | { kind: "ambiguous"; candidates: MemberCandidate[] }
  | { kind: "charge"; label: string }
  | { kind: "none" };
