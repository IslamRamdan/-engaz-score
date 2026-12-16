import { ReactNode } from "react";
import { usePermission } from "@/hooks/usePermission";

interface CanProps {
    permission?: string;
    anyPermission?: string[];
    allPermissions?: string[];
    role?: string;
    fallback?: ReactNode;
    children: ReactNode;
}

export default function Can({
    permission,
    anyPermission,
    allPermissions,
    role,
    fallback = null,
    children,
}: CanProps) {
    const { can, canAny, canAll, hasRole } = usePermission();

    let allowed = true;

    if (role && !hasRole(role)) {
        allowed = false;
    }

    if (allowed && permission && !can(permission)) {
        allowed = false;
    }

    if (allowed && anyPermission && !canAny(anyPermission)) {
        allowed = false;
    }

    if (allowed && allPermissions && !canAll(allPermissions)) {
        allowed = false;
    }

    return allowed ? <>{children}</> : <>{fallback}</>;
}
