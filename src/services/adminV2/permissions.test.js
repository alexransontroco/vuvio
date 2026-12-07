import { describe, expect, it } from 'vitest';
import { canAccessAdminV2Module, canEditAdminV2Workspace, resolveAdminV2Permissions } from './permissions.js';

const from = (role, modules = [], admin = false) => resolveAdminV2Permissions({ claims: { email_verified: true, adminWorkspaceRole: role, adminWorkspaceModules: modules, admin } });

describe('Admin V2 module presentation permissions', () => {
  it('keeps sensitive Administration separate from a cofounder Workspace role', () => {
    const cofounder = from('cofounder');
    expect(canAccessAdminV2Module(cofounder, 'investors')).toBe(true);
    expect(canAccessAdminV2Module(cofounder, 'users')).toBe(false);
    expect(canAccessAdminV2Module(cofounder, 'documents')).toBe(false);
    expect(canAccessAdminV2Module(cofounder, 'analytics')).toBe(false);
  });
  it('limits collaborators and viewers to explicit modules', () => {
    const collaborator = from('collaborator', ['roadmap']);
    expect(canAccessAdminV2Module(collaborator, 'roadmap')).toBe(true);
    expect(canAccessAdminV2Module(collaborator, 'investors')).toBe(false);
    const viewer = from('viewer', ['investor']);
    expect(canAccessAdminV2Module(viewer, 'investors')).toBe(true);
    expect(canEditAdminV2Workspace(viewer, 'investors')).toBe(false);
  });
  it('requires a verified email and a separate admin claim for sensitive modules', () => {
    const owner = from('owner');
    expect(canAccessAdminV2Module(owner, 'users')).toBe(false);
    expect(canAccessAdminV2Module(from('owner', [], true), 'users')).toBe(true);
    expect(resolveAdminV2Permissions({ claims: { adminWorkspaceRole: 'owner' } }).role).toBeNull();
  });
});
