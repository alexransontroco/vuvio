import { useState } from 'react';
import { useWorkspaceCollection } from '../services/adminV2/useWorkspaceCollection.js';
import { useAdminV2Permissions } from '../context/AdminV2PermissionContext.jsx';
import { canEditAdminV2Workspace } from '../services/adminV2/permissions.js';
import AdminV2WorkspaceConflict from './AdminV2WorkspaceConflict.jsx';

const kindByMode = { knowledge: 'knowledge', strategy: 'knowledge', market: 'knowledge', decisions: 'decision', hypotheses: 'hypothesis' };

export default function AdminV2SharedRegistry({ mode }) {
  const permissions = useAdminV2Permissions();
  const kind = kindByMode[mode];
  const shared = useWorkspaceCollection(kind);
  const [selected, setSelected] = useState(null);
  const [draft, setDraft] = useState(null);
  const record = shared.records.find(item => item.id === selected);
  const canEdit = canEditAdminV2Workspace(permissions, mode);
  const select = item => { setSelected(item.id); setDraft(item.data); };
  const update = patch => { setDraft(current => ({ ...current, ...patch })); if (record) shared.markUnsaved(record.legacyId); };
  return <section className="av2-card av2-section"><h1>{mode === 'knowledge' ? 'Knowledge Hub' : mode === 'hypotheses' ? 'Hypothèses' : mode === 'decisions' ? 'Décisions' : mode === 'strategy' ? 'Stratégie' : 'Marché'}</h1><p>Registre partagé autorisé · rôle {permissions.role}. Les documents Git restent réservés à l’Administration tant que leur diffusion protégée n’est pas disponible.</p><button type="button" onClick={shared.load} disabled={shared.status === 'loading'}>Charger les entrées partagées</button><p role="status">État : {shared.status}</p>{shared.error && <p role="alert">{shared.error}</p>}<div className="av2-connections-list">{shared.records.map(item => <button className="av2-connected-row" type="button" key={item.id} onClick={() => select(item)}>{item.legacyId} · version {item.version} · {item.status || 'statut absent'}</button>)}</div>{record && <article className="av2-connected-row"><h2>{record.legacyId}</h2><label>Contenu<textarea className="av2-knowledge-editor" value={draft?.content || ''} disabled={!canEdit} onChange={event => update({ content: event.target.value })} /></label><label>Statut<select value={draft?.validationStatus || ''} disabled={!canEdit} onChange={event => update({ validationStatus: event.target.value })}><option value="">Non renseigné</option><option>Brouillon</option><option>À vérifier</option><option>Validé par un responsable</option></select></label><p>Synchronisation : <strong>{shared.itemStates[record.id] || 'version partagée lue'}</strong> {canEdit && <button type="button" onClick={() => shared.publish(record.legacyId, draft)}>Enregistrer la version partagée</button>}</p><small>Créé {record.createdAt} par {record.createdBy} · modifié {record.updatedAt} par {record.updatedBy}</small>{canEdit && <AdminV2WorkspaceConflict shared={shared} kind={kind} legacyId={record.legacyId} data={draft} />}<p><button type="button" onClick={() => shared.loadHistory(record.legacyId)}>Voir l’historique partagé</button></p>{shared.history[record.id]?.versions.map(version => <details key={version.version}><summary>Version {version.version} · {version.at} · {version.authorUid}</summary><pre>{version.data?.content || JSON.stringify(version.data, null, 2)}</pre></details>)}</article>}</section>;
}
