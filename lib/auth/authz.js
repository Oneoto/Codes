/**
 * Authorisation helpers.
 * ----------------------
 * Central place to decide "who can do what" for admin-console features.
 *
 * The Procur console recognises two administrative levels:
 *   • `admin`      — Super Admin. Can do everything.
 *   • `sub_admin`  — Sub Admin. Only super admin can create/edit these.
 *                    Sub-admins can operate the marketplace on behalf of
 *                    sellers (create sellers, upload products, process
 *                    orders, dispatch + deliver, resolve support), but
 *                    CANNOT touch:
 *                      - User management (delete/deactivate/reset password)
 *                      - Payouts / financial config
 *                      - Reports / storefront analytics
 *                      - Settings / audit log / marketing / promos
 *                      - Status page (incidents / maintenance)
 *                      - Other sub-admins (that's a super-admin job)
 *                      - Reset demo data / backfills
 *
 * `isAdmin(session)` returns true for BOTH levels — use this at the API
 * layer to gate anything a sub-admin should also be able to do.
 * `isSuperAdmin(session)` locks a route down to `admin` only.
 */
export const ADMIN_ROLES = new Set(['admin', 'sub_admin'])

/** True when the caller is an admin OR sub-admin. */
export function isAdmin(session) {
  return !!session && ADMIN_ROLES.has(session.role)
}

/** True ONLY when the caller is the super admin. */
export function isSuperAdmin(session) {
  return !!session && session.role === 'admin'
}

/** Human-readable role name for the admin console UI. */
export function adminRoleLabel(role) {
  if (role === 'admin')     return 'Super Admin'
  if (role === 'sub_admin') return 'Sub Admin'
  return 'Admin'
}

/**
 * Path-level guard used by the catchall API. Returns { ok, error } so the
 * caller can `return json(error, 403)` directly.
 *
 * The `path` is the trailing part after `/api/` (e.g. `admin/users`,
 * `admin/reports/export`), and `method` is the HTTP verb.
 */
const SUPER_ADMIN_ONLY_PREFIXES = [
  'admin/audit-log',
  'admin/settings',
  'admin/reports',
  'admin/marketing',
  'admin/storefront-analytics',
  'admin/status/',
  'admin/reset-demo-data',
  'admin/backfill-order-fees',
  'admin/sub-admins',
]

/**
 * Individual admin/users action-level guards. Sub-admins may:
 *   - GET /admin/users                → list users
 *   - GET /admin/users/{id}/detail    → view a user
 *   - POST /admin/users               → create seller / retailer
 * Sub-admins may NOT:
 *   - PATCH /admin/users/{id}/status         (activate / deactivate)
 *   - POST  /admin/users/{id}/reset-password
 *   - DELETE /admin/users/{id}
 */
export function checkAdminPathAccess(session, path, method = 'GET') {
  if (!isAdmin(session)) return { ok: false, error: 'Admin only.' }
  if (isSuperAdmin(session)) return { ok: true }

  // sub_admin from here on.
  const p = String(path || '')
  const m = String(method || '').toUpperCase()

  if (SUPER_ADMIN_ONLY_PREFIXES.some((pref) => p === pref || p.startsWith(pref + '/'))) {
    return { ok: false, error: 'Only the Super Admin can access this section.' }
  }

  // /admin/users action-level rules.
  if (p.startsWith('admin/users/')) {
    if (p.endsWith('/status') || p.endsWith('/reset-password')) {
      return { ok: false, error: 'Only the Super Admin can change user status or reset passwords.' }
    }
    if (m === 'DELETE') {
      return { ok: false, error: 'Only the Super Admin can delete users.' }
    }
    // GET /admin/users/{id}/detail and other reads OK for sub-admin.
  }

  return { ok: true }
}
