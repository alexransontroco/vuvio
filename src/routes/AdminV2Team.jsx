import { useState } from 'react';
import { Check, ChevronRight, Lock, Shield, Users, X } from 'lucide-react';
import { adminModules, canAccessAdminV2Module, canEditAdminV2Workspace, restrictedWorkspaceModules } from '../services/adminV2/permissions.js';
import { sharedWorkspaceEnabled } from '../services/adminV2/sharedWorkspace.js';

const ROLES = ['owner', 'cofounder', 'collaborator', 'viewer'];

const ROLE_LABELS = {
  owner: 'Owner',
  cofounder: 'Co-Founder',
  collaborator: 'Technical Collaborator',
  viewer: 'Viewer (lecture seule)',
};

const ROLE_DESCRIPTIONS = {
  owner: 'Accès complet au Workspace — tous les modules de travail, lecture et écriture.',
  cofounder: 'Accès complet au Workspace — même périmètre que Owner pour les modules partagés.',
  collaborator: 'Accès aux modules explicitement assignés uniquement, en lecture/écriture.',
  viewer: "Lecture seule sur les modules assignés. Aucune commande d'édition.",
};

const TEAM = [
  {
    uid: 'alexandre',
    email: 'alexandre.ranson@gmail.com',
    name: 'Alexandre Ranson',
    role: 'owner',
    sensitiveAdmin: true,
    modules: [],
    note: 'Compte fondateur — accès Administration et Workspace complets via allowlist email.',
  },
  {
    uid: 'cecilia',
    email: 'cecilia.ranson@outlook.com',
    name: 'Cécilia Ranson',
    role: 'cofounder',
    sensitiveAdmin: false,
    modules: [],
    note: 'Co-Founder — accès Workspace complet. Administration sensible non activée.',
  },
  {
    uid: 'douglas',
    email: 'doug.benchetrit@gmail.com',
    name: 'Douglas Benchetrit',
    role: 'collaborator',
    sensitiveAdmin: false,
    modules: ['roadmap', 'knowledge', 'decision', 'hypothesis', 'investor', 'finance', 'product', 'objective'],
    note: 'Technical Collaborator — modules techniques et stratégiques. Administration sensible non activée.',
  },
];

const ALL_WORKSPACE_MODULES = [
  ['overview', "Vue d'ensemble"],
  ['roadmap', 'Roadmap'],
  ['experiments', 'Expérimentations'],
  ['investors', 'Investisseurs'],
  ['business', 'Business Plan'],
  ['funding', 'Financement'],
  ['strategy', 'Stratégie'],
  ['market', 'Étude de marché'],
  ['knowledge', 'Knowledge Hub'],
  ['decisions', 'Décisions'],
  ['hypotheses', 'Hypothèses'],
];

function RoleBadge({ role }) {
  const colors = {
    owner: '#31e6ea',
    cofounder: '#7dd3c0',
    collaborator: '#c4a4f0',
    viewer: '#8faabb',
  };
  return (
    <span style={{ background: '#0b1f2e', border: `1px solid ${colors[role] || '#3a5a6e'}`, color: colors[role] || '#c0d4e0', borderRadius: 5, padding: '3px 8px', fontSize: 11 }}>
      {ROLE_LABELS[role] || role}
    </span>
  );
}

function PermMatrix() {
  const moduleRows = ALL_WORKSPACE_MODULES;
  const resolveAccess = (role, moduleId) => {
    const perms = { role, sensitiveAdmin: false, modules: role === 'collaborator' ? TEAM.find(m => m.role === 'collaborator')?.modules || [] : [] };
    return canAccessAdminV2Module(perms, moduleId);
  };
  const resolveEdit = (role, moduleId) => {
    const perms = { role, sensitiveAdmin: false, modules: role === 'collaborator' ? TEAM.find(m => m.role === 'collaborator')?.modules || [] : [] };
    return canEditAdminV2Workspace(perms, moduleId);
  };

  return (
    <section className="av2-card av2-section" style={{ maxWidth: '100%', overflowX: 'auto', padding: 0 }}>
      <div className="av2-card-head"><h2><Shield size={16} />Matrice des permissions Workspace</h2></div>
      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
        <thead>
          <tr style={{ borderBottom: '1px solid #1d3a4a' }}>
            <th style={{ textAlign: 'left', padding: '10px 16px', color: '#7a9db0', fontWeight: 600 }}>Module</th>
            {ROLES.map(role => (
              <th key={role} style={{ textAlign: 'center', padding: '10px 12px', color: '#7a9db0', fontWeight: 600, whiteSpace: 'nowrap' }}>
                {ROLE_LABELS[role]}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {moduleRows.map(([id, label]) => (
            <tr key={id} style={{ borderBottom: '1px solid #111f2c' }}>
              <td style={{ padding: '8px 16px', color: '#c0d4e0' }}>{label}</td>
              {ROLES.map(role => {
                const access = resolveAccess(role, id);
                const edit = access && resolveEdit(role, id);
                return (
                  <td key={role} style={{ textAlign: 'center', padding: '8px 12px' }}>
                    {!access
                      ? <X size={13} color="#3a5a6e" />
                      : edit
                      ? <Check size={13} color="#31e6ea" />
                      : <span style={{ fontSize: 10, color: '#7a9db0' }}>lecture</span>}
                  </td>
                );
              })}
            </tr>
          ))}
          <tr style={{ borderBottom: '1px solid #111f2c', background: '#091723' }}>
            <td style={{ padding: '8px 16px', color: '#7a9db0', fontStyle: 'italic' }}>Modules Admin sensibles</td>
            {ROLES.map(role => (
              <td key={role} style={{ textAlign: 'center', padding: '8px 12px' }}>
                <Lock size={12} color="#3a5a6e" title="Administration sensible uniquement" />
              </td>
            ))}
          </tr>
        </tbody>
      </table>
      <p style={{ padding: '12px 16px', fontSize: 11, color: '#5a7a8a', margin: 0 }}>
        ✓ lecture + écriture · lecture · <X size={10} style={{ verticalAlign: 'middle' }} /> aucun accès · <Lock size={10} style={{ verticalAlign: 'middle' }} /> Administration sensible (Alexandre uniquement via allowlist)
      </p>
    </section>
  );
}

function MemberCard({ member, selected, onSelect }) {
  return (
    <button
      type="button"
      className="av2-connected-row"
      onClick={() => onSelect(member.uid === selected ? null : member.uid)}
      style={{ width: '100%', textAlign: 'left', display: 'block', padding: '14px 18px' }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 6 }}>
        <strong style={{ flex: 1 }}>{member.name}</strong>
        <RoleBadge role={member.role} />
        {member.sensitiveAdmin && (
          <span style={{ background: '#1a2e1a', border: '1px solid #2a5a2a', color: '#5dcf5d', borderRadius: 5, padding: '2px 7px', fontSize: 10 }}>Admin</span>
        )}
      </div>
      <span style={{ fontSize: 12, color: '#7a9db0' }}>{member.email}</span>
    </button>
  );
}

function MemberDetail({ member }) {
  const moduleAccess = ALL_WORKSPACE_MODULES.map(([id, label]) => {
    const perms = { role: member.role, sensitiveAdmin: member.sensitiveAdmin, modules: member.modules };
    const access = member.sensitiveAdmin || canAccessAdminV2Module(perms, id);
    const edit = access && (member.sensitiveAdmin || canEditAdminV2Workspace(perms, id));
    return { id, label, access, edit };
  });

  return (
    <section className="av2-card" style={{ padding: 20 }}>
      <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12, marginBottom: 16 }}>
        <div style={{ flex: 1 }}>
          <h2 style={{ margin: '0 0 4px', fontSize: 17 }}>{member.name}</h2>
          <p style={{ margin: 0, fontSize: 12, color: '#7a9db0' }}>{member.email}</p>
        </div>
        <RoleBadge role={member.role} />
      </div>
      <p style={{ fontSize: 12, color: '#a0bac8', marginBottom: 16, lineHeight: 1.5 }}>{member.note}</p>
      <p style={{ fontSize: 11, color: '#5a7a8a', marginBottom: 12, padding: '8px 12px', background: '#091723', borderRadius: 8 }}>
        <strong>Rôle : </strong>{ROLE_DESCRIPTIONS[member.role]}
        {member.modules.length > 0 && (
          <> · <strong>Modules assignés : </strong>{member.modules.join(', ')}</>
        )}
      </p>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: 8 }}>
        {moduleAccess.map(({ id, label, access, edit }) => (
          <div
            key={id}
            style={{
              display: 'flex', alignItems: 'center', gap: 8, padding: '7px 10px',
              background: access ? '#0b1f2e' : '#070f17', borderRadius: 7,
              border: `1px solid ${access ? '#1d3a4a' : '#0f1e2a'}`,
              opacity: access ? 1 : 0.5,
            }}
          >
            {access
              ? edit ? <Check size={12} color="#31e6ea" /> : <span style={{ width: 12, height: 12, display: 'inline-block', background: '#3a5a6e', borderRadius: 2 }} />
              : <X size={12} color="#2a4055" />}
            <span style={{ fontSize: 11, color: access ? '#c0d4e0' : '#3a5a6e' }}>{label}</span>
          </div>
        ))}
      </div>
    </section>
  );
}

export default function AdminV2Team() {
  const [selected, setSelected] = useState(null);

  const selectedMember = TEAM.find(m => m.uid === selected);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div className="av2-heading">
        <div>
          <h1>Équipe & Permissions</h1>
          <p>Rôles Workspace · 3 membres configurés · Backend partagé {sharedWorkspaceEnabled ? 'actif' : 'non activé'}</p>
        </div>
        <span className="av2-state">{sharedWorkspaceEnabled ? 'Backend actif' : 'Préparé · non activé'}</span>
      </div>

      {!sharedWorkspaceEnabled && (
        <div style={{ background: '#1a1200', border: '1px solid #4a3800', borderRadius: 10, padding: '12px 16px' }}>
          <p style={{ margin: 0, fontSize: 12, color: '#e5b56a', lineHeight: 1.5 }}>
            <strong>Backend partagé non activé.</strong> Les rôles ci-dessous sont préparés mais ne sont pas encore assignés comme custom claims Firebase.
            L'activation requiert <code>ADMIN_WORKSPACE_API_ENABLED=true</code> côté Functions et <code>VITE_ADMIN_V2_SHARED_WORKSPACE=true</code> côté frontend, plus une attribution manuelle des claims via la console Firebase Admin SDK.
          </p>
        </div>
      )}

      <div className="av2-grid av2-kpis" style={{ gridTemplateColumns: 'repeat(3, minmax(0, 1fr))' }}>
        {TEAM.map(member => (
          <div key={member.uid} className="av2-card av2-kpi">
            <div className="av2-kpi-label"><Users size={18} /><span>{ROLE_LABELS[member.role]}</span></div>
            <strong style={{ fontSize: 16 }}>{member.name.split(' ')[0]}</strong>
            <small>{member.email}</small>
            {member.sensitiveAdmin && <small style={{ color: '#5dcf5d' }}>Accès Administration sensible</small>}
          </div>
        ))}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
        <section className="av2-card">
          <div className="av2-card-head"><h2><Users size={16} />Membres</h2></div>
          <div style={{ padding: '8px 0' }}>
            {TEAM.map(member => (
              <MemberCard key={member.uid} member={member} selected={selected} onSelect={setSelected} />
            ))}
          </div>
        </section>

        {selectedMember
          ? <MemberDetail member={selectedMember} />
          : (
            <section className="av2-card av2-section">
              <h2>Comment assigner les rôles</h2>
              <p>Les rôles Workspace sont des <strong>Firebase custom claims</strong> assignés manuellement via le SDK Admin :</p>
              <ol style={{ fontSize: 12, color: '#a0bac8', paddingLeft: 18, lineHeight: 2 }}>
                <li>Récupérer l'UID Firebase du compte cible (Console Firebase Auth)</li>
                <li>Exécuter <code>admin.auth().setCustomUserClaims(uid, {'{'} adminWorkspaceRole: 'cofounder', email_verified: true {'}'})</code></li>
                <li>L'utilisateur doit se déconnecter et se reconnecter pour rafraîchir le token</li>
                <li>Activer <code>ADMIN_WORKSPACE_API_ENABLED</code> et <code>VITE_ADMIN_V2_SHARED_WORKSPACE</code> en même temps</li>
              </ol>
              <p style={{ marginTop: 12 }}>Sélectionner un membre pour voir ses permissions détaillées.</p>
            </section>
          )}
      </div>

      <PermMatrix />

      <section className="av2-card av2-section">
        <h2>Sécurité — points d'attention avant activation</h2>
        <ul style={{ fontSize: 12, color: '#a0bac8', paddingLeft: 18, lineHeight: 2 }}>
          <li>
            <strong>Bundle Vite (documents) :</strong> <code>AdminDocsPage.jsx</code> inclut les Markdown du dépôt dans un chunk lazy.
            Ce chunk est inaccessible via l'UI pour les rôles Workspace (guard <code>canAccessAdminV2Module</code>), mais son hash est public.
            <strong> Mitigation production :</strong> servir les documents via Cloud Function authentifiée au lieu de <code>import.meta.glob</code>.
          </li>
          <li>
            <strong>Règles Firestore <code>users</code> :</strong> les profils utilisateurs sont lisibles par tout compte authentifié.
            Ne pas exposer le répertoire d'utilisateurs dans les modules Workspace avant revue des règles.
          </li>
          <li>
            <strong>Pas de déploiement automatique :</strong> l'activation requiert une décision explicite (voir plan de mise en production).
          </li>
        </ul>
      </section>
    </div>
  );
}
