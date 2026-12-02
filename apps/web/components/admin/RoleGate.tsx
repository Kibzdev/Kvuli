import type { AdminMinRole } from "@/constants";
import { meetsMinRole } from "@/lib/admin/access";
import type { Session } from "next-auth";

/**
 * Client/server-agnostic visibility wrapper — hides `children` when the
 * session role doesn't meet `minRole`. Convenience only, paired with (never
 * a substitute for) the API guard. See INFORMATION ARCHITECTURE.md §4.
 */
const RoleGate = ({
  session,
  minRole,
  fallback = null,
  children,
}: {
  session: Session | null;
  minRole: AdminMinRole;
  fallback?: React.ReactNode;
  children: React.ReactNode;
}) => {
  if (!meetsMinRole(session?.user?.role, minRole)) return <>{fallback}</>;
  return <>{children}</>;
};

export default RoleGate;
