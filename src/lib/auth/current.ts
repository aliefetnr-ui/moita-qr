import "server-only";
import { cookies } from "next/headers";
import { readSession, SESSION_COOKIE, type Role } from "./session.ts";

export async function getRole(): Promise<Role | null> {
  return readSession((await cookies()).get(SESSION_COOKIE)?.value);
}

/** Yönetici, baristanın yapabildiği her şeyi yapabilir. */
export async function hasRole(required: Role): Promise<boolean> {
  const role = await getRole();
  return role === "admin" || role === required;
}
