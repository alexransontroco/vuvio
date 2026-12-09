export const adminModules = new Set(['users', 'creators', 'lives', 'moderation', 'infrastructure', 'streams', 'realtime', 'health', 'diagnostics', 'audits', 'team']);
export const restrictedWorkspaceModules = new Set(['analytics', 'marketing', 'acquisition', 'documents', 'connections', 'product']);
const modulePermission = {
  product: 'product', roadmap: 'roadmap', experiments: 'experiment',
  dossier: 'knowledge',
  strategy: 'knowledge', market: 'knowledge', knowledge: 'knowledge',
  decisions: 'decision', hypotheses: 'hypothesis', investors: 'investor',
  business: 'finance', funding: 'finance', objectives: 'objective',
  'ai-ops': 'roadmap',
};

export function resolveAdminV2Permissions({ claims = {}, email = '', legacyAdmin = false } = {}) {
  const role = claims.email_verified === true && ['owner', 'cofounder', 'collaborator', 'viewer'].includes(claims.adminWorkspaceRole) ? claims.adminWorkspaceRole : null;
  const sensitiveAdmin = legacyAdmin || claims.admin === true;
  const modules = Array.isArray(claims.adminWorkspaceModules) ? claims.adminWorkspaceModules.filter(value => typeof value === 'string') : [];
  return { role, sensitiveAdmin, modules, email };
}

export function canAccessAdminV2Module(permissions, id) {
  if (permissions.sensitiveAdmin) return true;
  if (!permissions.role || adminModules.has(id) || restrictedWorkspaceModules.has(id) || id === 'pitch') return false;
  if (id === 'overview') return true;
  const required = modulePermission[id];
  if (!required) return false;
  if (permissions.role === 'owner' || permissions.role === 'cofounder') return true;
  return permissions.modules.includes(required);
}

export function canEditAdminV2Workspace(permissions, id) {
  if (!canAccessAdminV2Module(permissions, id)) return false;
  if (permissions.role === 'viewer') return false;
  return permissions.sensitiveAdmin || ['owner', 'cofounder', 'collaborator'].includes(permissions.role);
}
