import { DefaultSession } from "next-auth";

// Extends next-auth's session/user/jwt shapes with the users.role column
// (see packages/database/src/schema/users.ts) so the admin sidebar and
// RoleGate can gate on it. Populated in auth.ts (authorize/jwt/session).
declare module "next-auth" {
  interface User {
    role?: "USER" | "ADMIN" | "SUPER_ADMIN";
  }

  interface Session {
    user: {
      role?: "USER" | "ADMIN" | "SUPER_ADMIN";
    } & DefaultSession["user"];
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    role?: "USER" | "ADMIN" | "SUPER_ADMIN";
  }
}
