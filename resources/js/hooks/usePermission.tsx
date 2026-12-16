import { usePage } from "@inertiajs/react";

export interface PermissionUser {
    id?: number;
    name?: string;
    email?: string;
    phone?: string | null;
    company_id?: number | null;
    company_name?: string | null;
    role?: string | null;
    is_active?: boolean;
    roles?: string[];
    permissions?: string[];
}

interface AuthBag {
    user?: PermissionUser | null;
    company?: unknown;
}

export function usePermission() {
    const { props } = usePage();
    const auth = (props as unknown as { auth?: AuthBag }).auth;
    const user = auth?.user ?? null;

    const roles = Array.isArray(user?.roles) ? user.roles : [];
    const permissions = Array.isArray(user?.permissions)
        ? user.permissions
        : [];

    const hasRole = (role: string): boolean => roles.includes(role);

    const hasAnyRole = (targetRoles: string[]): boolean =>
        targetRoles.some((role) => roles.includes(role));

    const can = (permission: string): boolean => {
        if (!user || user.is_active === false) return false;
        if (hasRole("super-admin")) return true;
        return permissions.includes(permission);
    };

    const canAny = (targetPermissions: string[]): boolean =>
        targetPermissions.some((permission) => can(permission));

    const canAll = (targetPermissions: string[]): boolean =>
        targetPermissions.every((permission) => can(permission));

    return {
        user,
        roles,
        permissions,
        hasRole,
        hasAnyRole,
        can,
        canAny,
        canAll,
    };
}
