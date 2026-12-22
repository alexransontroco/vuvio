// @vitest-environment node
/**
 * AdminV2Permissions.test.jsx — Tests de la barrière d'accès Admin V1 et V2
 *
 * Couvre les fonctions pures uniquement (pas de composants React, pas de jsdom).
 *
 * Vérifie :
 *   - isPrimaryAdminEmail : seuls Alexandre et Christophe → true
 *   - isAdminEmail : les 4 admins → true
 *   - resolveAdminV2Permissions : legacyAdmin uniquement pour PRIMARY_ADMINS
 */
import { describe, expect, it } from 'vitest';
import { isPrimaryAdminEmail, isAdminEmail } from '../constants/adminEmails.js';

// ── isPrimaryAdminEmail / isAdminEmail ────────────────────────────────────────

describe('adminEmails constants', () => {
  it('isPrimaryAdminEmail — PRIMARY_ADMINS retournent true', () => {
    expect(isPrimaryAdminEmail('alexandre.ranson@gmail.com')).toBe(true);
    expect(isPrimaryAdminEmail('christophe.ranson@gmail.com')).toBe(true);
  });

  it('isPrimaryAdminEmail — Cécilia et Douglas retournent false', () => {
    expect(isPrimaryAdminEmail('cecilia.ranson@outlook.com')).toBe(false);
    expect(isPrimaryAdminEmail('doug.benchetrit@gmail.com')).toBe(false);
  });

  it('isPrimaryAdminEmail — email inconnu retourne false', () => {
    expect(isPrimaryAdminEmail('hacker@example.com')).toBe(false);
    expect(isPrimaryAdminEmail(null)).toBe(false);
    expect(isPrimaryAdminEmail(undefined)).toBe(false);
    expect(isPrimaryAdminEmail('')).toBe(false);
  });

  it('isAdminEmail — tous les 4 admins retournent true', () => {
    expect(isAdminEmail('alexandre.ranson@gmail.com')).toBe(true);
    expect(isAdminEmail('christophe.ranson@gmail.com')).toBe(true);
    expect(isAdminEmail('cecilia.ranson@outlook.com')).toBe(true);
    expect(isAdminEmail('doug.benchetrit@gmail.com')).toBe(true);
  });

  it('isAdminEmail — email non-admin retourne false', () => {
    expect(isAdminEmail('stranger@example.com')).toBe(false);
  });
});

// ── resolveAdminV2Permissions ─────────────────────────────────────────────────

import { canAccessAdminV2Module, resolveAdminV2Permissions } from '../services/adminV2/permissions.js';

describe('resolveAdminV2Permissions — legacyAdmin limité aux PRIMARY_ADMINS', () => {
  it('Alexandre → sensitiveAdmin=true', () => {
    const perms = resolveAdminV2Permissions({ claims: { admin: true }, email: 'alexandre.ranson@gmail.com', legacyAdmin: true });
    expect(perms.sensitiveAdmin).toBe(true);
    expect(canAccessAdminV2Module(perms, 'creators')).toBe(true);
  });

  it('Cécilia (legacyAdmin=false) → sensitiveAdmin=false sans workspace claims', () => {
    const perms = resolveAdminV2Permissions({ claims: {}, email: 'cecilia.ranson@outlook.com', legacyAdmin: false });
    expect(perms.sensitiveAdmin).toBe(false);
  });

  it('Cécilia (cofounder via claims) → role=cofounder', () => {
    const perms = resolveAdminV2Permissions({
      claims: { adminWorkspaceRole: 'cofounder', email_verified: true },
      email: 'cecilia.ranson@outlook.com',
      legacyAdmin: false,
    });
    expect(perms.role).toBe('cofounder');
    expect(perms.sensitiveAdmin).toBe(false);
  });

  it('Douglas (collaborator) → role=collaborator, sensitiveAdmin=false', () => {
    const perms = resolveAdminV2Permissions({
      claims: { adminWorkspaceRole: 'collaborator', email_verified: true },
      email: 'doug.benchetrit@gmail.com',
      legacyAdmin: false,
    });
    expect(perms.role).toBe('collaborator');
    expect(perms.sensitiveAdmin).toBe(false);
  });
});
