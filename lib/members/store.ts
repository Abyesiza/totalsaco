"use client";

import { useSyncExternalStore } from "react";
import { seedMembers } from "@/lib/data";
import type { CircleMember } from "@/types/members";

/*
 * Prototype storage: members, password hashes and the session live in this browser's localStorage.
 * Replace with a server API, server-side password hashing and HTTP-only session cookies before real use.
 */
const MEMBERS_KEY = "sac.admin.members.v2";
const SESSION_KEY = "sac.session.v1";
const listeners = new Set<() => void>();
let membersCache: CircleMember[] | null = null;
let sessionCache: string | null | undefined;

function readMembers(): CircleMember[] {
  if (membersCache) return membersCache;
  try {
    const stored = window.localStorage.getItem(MEMBERS_KEY);
    membersCache = stored ? (JSON.parse(stored) as CircleMember[]) : seedMembers;
  } catch {
    membersCache = seedMembers;
  }
  return membersCache;
}

function readSessionId(): string | null {
  if (sessionCache === undefined) {
    try {
      sessionCache = window.localStorage.getItem(SESSION_KEY);
    } catch {
      sessionCache = null;
    }
  }
  return sessionCache;
}

function notify(): void {
  listeners.forEach((listener) => listener());
}

function writeMembers(members: CircleMember[]): void {
  membersCache = members;
  window.localStorage.setItem(MEMBERS_KEY, JSON.stringify(members));
  notify();
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  const onStorage = (event: StorageEvent) => {
    if (event.key === MEMBERS_KEY) membersCache = null;
    else if (event.key === SESSION_KEY) sessionCache = undefined;
    else return;
    listener();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

const EMPTY: CircleMember[] = [];

export function useMembers(): CircleMember[] {
  return useSyncExternalStore(subscribe, readMembers, () => EMPTY);
}

export type SessionState = { status: "loading" } | { status: "signed-out" } | { status: "signed-in"; user: CircleMember };

const LOADING: SessionState = { status: "loading" };
const SIGNED_OUT: SessionState = { status: "signed-out" };
let sessionSnapshot: { id: string | null; members: CircleMember[]; state: SessionState } | null = null;

function readSession(): SessionState {
  const id = readSessionId();
  const members = readMembers();
  if (sessionSnapshot?.id === id && sessionSnapshot.members === members) return sessionSnapshot.state;
  const user = id ? members.find((m) => m.id === id) : undefined;
  const state: SessionState = user ? { status: "signed-in", user } : SIGNED_OUT;
  sessionSnapshot = { id, members, state };
  return state;
}

/** The signed-in user; "loading" during server rendering and hydration. */
export function useSession(): SessionState {
  return useSyncExternalStore(subscribe, readSession, () => LOADING);
}

async function hashPassword(password: string, salt: string): Promise<string> {
  const bytes = new TextEncoder().encode(`${salt}:${password}`);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

export async function passwordFields(password: string): Promise<Pick<CircleMember, "passwordHash" | "passwordSalt">> {
  const salt = newMemberId();
  return { passwordSalt: salt, passwordHash: await hashPassword(password, salt) };
}

export async function signIn(email: string, password: string): Promise<CircleMember | null> {
  const user = readMembers().find((m) => m.email === normalizeEmail(email));
  if (!user?.passwordHash) return null;
  if ((await hashPassword(password, user.passwordSalt)) !== user.passwordHash) return null;
  sessionCache = user.id;
  window.localStorage.setItem(SESSION_KEY, user.id);
  notify();
  return user;
}

export function signOut(): void {
  sessionCache = null;
  window.localStorage.removeItem(SESSION_KEY);
  notify();
}

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function nextMemberNo(members: CircleMember[]): string {
  const highest = members.reduce((max, m) => Math.max(max, Number.parseInt(m.memberNo, 10) || 0), 0);
  return String(highest + 1).padStart(4, "0");
}

export function saveMember(member: CircleMember): void {
  const members = readMembers();
  const exists = members.some((m) => m.id === member.id);
  writeMembers(exists ? members.map((m) => (m.id === member.id ? member : m)) : [...members, member]);
}

export function deleteMember(id: string): void {
  writeMembers(readMembers().filter((m) => m.id !== id));
}

/** Sets a new password; used by admins for any member and by members for themselves. */
export async function setPassword(id: string, password: string): Promise<void> {
  const fields = await passwordFields(password);
  writeMembers(readMembers().map((m) => (m.id === id ? { ...m, ...fields } : m)));
}

/** Checks a member's current password without changing the session. */
export async function verifyPassword(id: string, password: string): Promise<boolean> {
  const user = readMembers().find((m) => m.id === id);
  return Boolean(user?.passwordHash) && (await hashPassword(password, user!.passwordSalt)) === user!.passwordHash;
}

export function addMembers(incoming: Omit<CircleMember, "memberNo">[]): void {
  const members = [...readMembers()];
  for (const member of incoming) members.push({ ...member, memberNo: nextMemberNo(members) });
  writeMembers(members);
}

/** Remembers description text an admin linked to this member so future statements match it. */
export function addAlias(id: string, alias: string): void {
  const value = alias.trim().toUpperCase();
  if (!value) return;
  writeMembers(
    readMembers().map((m) => (m.id === id && !m.aliases.includes(value) ? { ...m, aliases: [...m.aliases, value] } : m)),
  );
}

/** Adds a phone number to a member unless any member already has it. */
export function addPhone(id: string, phone: string, canonical: (value: string) => string | null): void {
  const target = canonical(phone);
  const members = readMembers();
  if (!target || members.some((m) => m.phones.some((p) => canonical(p) === target))) return;
  writeMembers(members.map((m) => (m.id === id ? { ...m, phones: [...m.phones, phone] } : m)));
}

export function newMemberId(): string {
  return typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `m-${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

/** Splits a comma/semicolon/newline separated field into clean values. */
export function splitList(value: string): string[] {
  return value
    .split(/[,;\n]/)
    .map((v) => v.trim())
    .filter(Boolean);
}

/**
 * Parses pasted rows: name, email, phones (several separated by "|"). A header row is skipped.
 * Imported members have no password until an admin sets one.
 */
export function parseMembersCsv(text: string): Omit<CircleMember, "memberNo">[] {
  return text
    .split(/\r?\n/)
    .map((line) => line.split(/,|\t/).map((cell) => cell.trim().replace(/^"|"$/g, "")))
    .filter(([name]) => name && !/^name$/i.test(name))
    .map(([name, email = "", phones = ""]) => ({
      id: newMemberId(),
      name,
      email: normalizeEmail(email),
      role: "member" as const,
      phones: phones
        .split(/[|;]/)
        .map((p) => p.trim())
        .filter(Boolean),
      aliases: [],
      passwordHash: "",
      passwordSalt: "",
    }));
}
