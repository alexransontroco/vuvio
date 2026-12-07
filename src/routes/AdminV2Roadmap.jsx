import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import adminRoadmap from '../../docs/ops/admin-audit/ADMIN_IMPROVEMENT_ROADMAP.md?raw';
import assumptions from '../../docs/strategy/ASSUMPTIONS_AND_VALIDATION.md?raw';
import { useWorkspaceCollection } from '../services/adminV2/useWorkspaceCollection.js';
import AdminV2WorkspaceConflict from './AdminV2WorkspaceConflict.jsx';
import { useAdminV2Permissions } from '../context/AdminV2PermissionContext.jsx';
import { canEditAdminV2Workspace } from '../services/adminV2/permissions.js';

const sourcePath = { roadmap: 'docs/ops/admin-audit/ADMIN_IMPROVEMENT_ROADMAP.md', experiments: 'docs/strategy/ASSUMPTIONS_AND_VALIDATION.md' };
const parseRows = (text, mode) => text.split('\n').filter(line => mode === 'experiments' ? /^\| H\d+ \|/.test(line) : /^\| \d+ —/.test(line)).map(line => {
  const [id, first, second, third] = line.split('|').slice(1, 5).map(cell => cell.trim());
  return mode === 'experiments' ? { id, title: first, detail: second, declaredStatus: third } : { id, title: second, detail: third, horizon: first };
});
const read = key => { try { return JSON.parse(localStorage.getItem(key)) || {}; } catch { return {}; } };

export default function AdminV2Roadmap({ mode = 'roadmap' }) {
  const canEdit = canEditAdminV2Workspace(useAdminV2Permissions(), mode);
  const shared = useWorkspaceCollection(mode === 'experiments' ? 'experiment' : 'roadmap');
  const storageKey = `vuvio-admin-v2-${mode}-tracking`;
  const [tracking, setTracking] = useState(() => read(storageKey));
  const [search, setSearch] = useState('');
  const rows = useMemo(() => parseRows(mode === 'experiments' ? assumptions : adminRoadmap, mode), [mode]);
  useEffect(() => { localStorage.setItem(storageKey, JSON.stringify(tracking)); }, [storageKey, tracking]);
  const update = (id, patch) => { if (!canEdit) return; shared.markUnsaved(id); setTracking(current => ({ ...current, [id]: { ...current[id], ...patch, updatedAt: new Date().toISOString() } })); };
  const visible = rows.filter(row => `${row.id} ${row.title} ${row.detail}`.toLocaleLowerCase().includes(search.trim().toLocaleLowerCase()));
  return <div className="av2-roadmap"><div className="av2-heading"><div><h1>{mode === 'experiments' ? 'Expérimentations' : 'Roadmap'}</h1><p>Éléments issus de {sourcePath[mode]} · suivi local dans ce navigateur · partage {shared.enabled ? 'sur demande' : 'non activé'}</p></div><Link to={mode === 'experiments' ? '/admin-v2/roadmap' : '/admin-v2/experiments'}>{mode === 'experiments' ? 'Roadmap' : 'Expérimentations'}</Link></div>
    <div className="av2-card av2-section"><input aria-label="Rechercher un chantier" placeholder="Rechercher un lot ou une hypothèse" value={search} onChange={event => setSearch(event.target.value)} />{visible.map(row => { const item = tracking[row.id] || {}; const recordId = `${mode === 'experiments' ? 'experiment' : 'roadmap'}:${encodeURIComponent(row.id)}`; return <article className="av2-connected-row" key={row.id}><h2>{row.id} · {row.title}</h2><p>{row.detail}</p><small>{mode === 'experiments' ? `État déclaré dans le document source : ${row.declaredStatus || 'non indiqué'}` : `Horizon documenté : ${row.horizon || 'non indiqué'}`} · état d’exécution actuel : {item.status || 'non renseigné'}</small><div className="av2-investor-form"><label>Statut suivi<select value={item.status || ''} onChange={event => update(row.id, { status: event.target.value })}><option value="">Non renseigné</option>{['À vérifier', 'En cours', 'Bloqué', 'Testé', 'Terminé'].map(status => <option key={status}>{status}</option>)}</select></label><label>Priorité actuelle<input value={item.priority || ''} onChange={event => update(row.id, { priority: event.target.value })} placeholder="À renseigner" /></label><label>Branche<input value={item.branch || ''} onChange={event => update(row.id, { branch: event.target.value })} placeholder="Branche vérifiée" /></label><label>Tests / preuves<input value={item.tests || ''} onChange={event => update(row.id, { tests: event.target.value })} placeholder="Test ou preuve" /></label><label>Blocage<input value={item.blocker || ''} onChange={event => update(row.id, { blocker: event.target.value })} placeholder="Blocage constaté" /></label><label>Prochaine action<input value={item.nextAction || ''} onChange={event => update(row.id, { nextAction: event.target.value })} placeholder="Action vérifiée" /></label></div><p>Synchronisation : <strong>{shared.itemStates[recordId] || 'stockage local uniquement'}</strong> {shared.enabled && Object.keys(item).length > 0 && <button type="button" onClick={() => shared.publish(row.id, item)}>Partager ce suivi</button>}</p><AdminV2WorkspaceConflict shared={shared} kind={mode === 'experiments' ? 'experiment' : 'roadmap'} legacyId={row.id} data={item} /><p><Link to={`/admin-v2/documents?doc=${encodeURIComponent(sourcePath[mode])}`}>Lire la source</Link></p></article>; })}{!visible.length && <p>Aucun élément documenté ne correspond à la recherche.</p>}</div>
    <section className="av2-card av2-section"><h2>Suivis partagés</h2><p>{shared.enabled ? 'Lecture sur demande ; les suivis locaux restent inchangés.' : 'Backend partagé non activé ; les modifications restent sur cet appareil.'}</p>{shared.enabled && <><button type="button" onClick={shared.load}>Charger les suivis partagés</button><p>État : {shared.status}</p>{shared.error && <p role="alert">{shared.error}</p>}{shared.records.map(record => <p key={record.id}>{record.legacyId} · version {record.version} · {record.data?.status || 'statut absent'} {tracking[record.legacyId] ? '· brouillon local présent' : <button type="button" onClick={() => setTracking(current => ({ ...current, [record.legacyId]: record.data }))}>Copier dans un brouillon local</button>}</p>)}</>}</section>
  </div>;
}
