import { useState } from 'react';
import { useWorkspaceCollection } from '../services/adminV2/useWorkspaceCollection.js';
import { useAdminV2Permissions } from '../context/AdminV2PermissionContext.jsx';
import { canEditAdminV2Workspace } from '../services/adminV2/permissions.js';
import AdminV2WorkspaceConflict from './AdminV2WorkspaceConflict.jsx';

export default function AdminV2SharedTracker({ mode }) {
  const kind = mode === 'experiments' ? 'experiment' : 'roadmap';
  const shared = useWorkspaceCollection(kind);
  const canEdit = canEditAdminV2Workspace(useAdminV2Permissions(), mode);
  const [selected, setSelected] = useState(null);
  const [draft, setDraft] = useState(null);
  const record = shared.records.find(item => item.id === selected);
  const select = item => { setSelected(item.id); setDraft(item.data); };
  const update = patch => { setDraft(current => ({ ...current, ...patch })); if (record) shared.markUnsaved(record.legacyId); };
  return <section className="av2-card av2-section"><h1>{mode === 'experiments' ? 'Expérimentations' : 'Roadmap'}</h1><p>Suivis partagés autorisés. Les documents techniques Git ne sont pas chargés dans cet espace.</p><button type="button" onClick={shared.load} disabled={shared.status === 'loading'}>Charger les suivis</button><p role="status">État : {shared.status}</p>{shared.error && <p role="alert">{shared.error}</p>}<div className="av2-connections-list">{shared.records.map(item => <button type="button" className="av2-connected-row" key={item.id} onClick={() => select(item)}>{item.legacyId} · {item.status || 'statut absent'} · version {item.version}</button>)}</div>{record && <article className="av2-connected-row"><h2>{record.legacyId}</h2><label>Statut<select value={draft?.status || ''} disabled={!canEdit} onChange={event => update({ status: event.target.value })}><option value="">Non renseigné</option>{['À vérifier', 'En cours', 'Bloqué', 'Testé', 'Terminé'].map(status => <option key={status}>{status}</option>)}</select></label><label>Prochaine action<input value={draft?.nextAction || ''} disabled={!canEdit} onChange={event => update({ nextAction: event.target.value })} /></label><label>Blocage<input value={draft?.blocker || ''} disabled={!canEdit} onChange={event => update({ blocker: event.target.value })} /></label><p>Synchronisation : <strong>{shared.itemStates[record.id] || 'version partagée lue'}</strong> {canEdit && <button type="button" onClick={() => shared.publish(record.legacyId, draft)}>Enregistrer la version partagée</button>}</p><small>Créé {record.createdAt} par {record.createdBy} · modifié {record.updatedAt} par {record.updatedBy}</small>{canEdit && <AdminV2WorkspaceConflict shared={shared} kind={kind} legacyId={record.legacyId} data={draft} />}<p><button type="button" onClick={() => shared.loadHistory(record.legacyId)}>Voir l’historique partagé</button></p>{shared.history[record.id]?.versions.map(version => <details key={version.version}><summary>Version {version.version} · {version.at} · {version.authorUid}</summary><pre>{JSON.stringify(version.data, null, 2)}</pre></details>)}</article>}</section>;
}
