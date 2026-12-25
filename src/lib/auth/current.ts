import "server-only";
import { cookies } from "next/headers";
import { readSession, SESSION_COOKIE, type Role } from "./session.ts";

/** Yönetici, baristanın yapabildiği her şeyi yapabilir. */
export async function hasRole(required: Role): Promise<boolean> {
  const role = readSession((await cookies()).get(SESSION_COOKIE)?.value);
  return role === "admin" || role === required;
}
