import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { listStrategicRecords } from '../services/adminV2/knowledge.js';
import { useWorkspaceCollection } from '../services/adminV2/useWorkspaceCollection.js';
import AdminV2WorkspaceConflict from './AdminV2WorkspaceConflict.jsx';

export const knowledgeStorageKey = 'vuvio-admin-v2-knowledge-drafts-v1';
const readDrafts = () => { try { const data = JSON.parse(localStorage.getItem(knowledgeStorageKey)); return data && typeof data === 'object' && !Array.isArray(data) ? data : {}; } catch { return {}; } };
const moduleNames = { knowledge: 'Knowledge Hub', strategy: 'Stratégie', market: 'Étude de marché', decisions: 'Décisions', hypotheses: 'Hypothèses' };

export default function AdminV2KnowledgeHub({ mode = 'knowledge' }) {
  const { user } = useAuth();
  const records = useMemo(() => listStrategicRecords(), []);
  const [stored, setStored] = useState(readDrafts);
  const [selectedId, setSelectedId] = useState(() => {
    const requested = new URLSearchParams(window.location.search).get('record');
    return records.some(item => item.id === requested) ? requested : (mode === 'knowledge' ? records[0]?.id : records.find(item => item.module === mode)?.id);
  });
  const [query, setQuery] = useState('');
  const selected = records.find(item => item.id === selectedId) || records[0];
  const sharedKind = selected.module === 'hypotheses' ? 'hypothesis' : selected.module === 'decisions' ? 'decision' : 'knowledge';
  const shared = useWorkspaceCollection(sharedKind);
  const saved = stored[selected.id];
  const [content, setContent] = useState(() => readDrafts()[selected.id]?.content ?? selected.content ?? '');
  const [validationStatus, setValidationStatus] = useState(() => readDrafts()[selected.id]?.validationStatus || 'Brouillon');
  const [error, setError] = useState('');
  const visible = records.filter(item => (mode === 'knowledge' || item.module === mode) && `${item.id} ${item.label} ${item.note || ''}`.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase()));
  const select = item => { setSelectedId(item.id); setContent(stored[item.id]?.content ?? item.content ?? ''); setValidationStatus(stored[item.id]?.validationStatus || 'Brouillon'); setError(''); };
  const save = () => {
    const previous = stored[selected.id];
    if (content === (previous?.content ?? selected.content ?? '') && validationStatus === (previous?.validationStatus || 'Brouillon')) return;
    const at = new Date().toISOString();
    const author = user?.email || user?.uid || 'Auteur non identifié';
    const version = { id: crypto.randomUUID(), content, validationStatus, author, updatedAt: at };
    const next = { ...stored, [selected.id]: { id: selected.id, content, validationStatus, author, updatedAt: at, source: selected.provenance, relatedDocuments: selected.relatedDocuments, consumers: selected.consumers, versions: [...(previous?.versions || []), version] } };
    try { localStorage.setItem(knowledgeStorageKey, JSON.stringify(next)); setStored(next); setError(''); }
    catch (cause) { setError(cause.message || 'Enregistrement local impossible.'); }
  };
  const restore = version => { setContent(version.content); setValidationStatus(version.validationStatus); };
  const sharedData = { content, validationStatus, source: selected.provenance, relatedDocuments: selected.relatedDocuments, consumers: selected.consumers };
  const publish = () => shared.publish(selected.id, sharedData);
  const copyShared = record => {
    if (stored[record.legacyId]) return;
    const next = { ...stored, [record.legacyId]: { id: record.legacyId, ...record.data, versions: [] } };
    localStorage.setItem(knowledgeStorageKey, JSON.stringify(next));
    setStored(next);
    setSelectedId(record.legacyId);
    setContent(record.data.content || '');
    setValidationStatus(record.data.validationStatus || 'Brouillon');
  };
  return <div className="av2-knowledge"><div className="av2-heading"><div><h1>{moduleNames[mode] || moduleNames.knowledge}</h1><p>Sources Markdown du dépôt · copies éditables et historique local · partage à préparer</p></div><Link to="/admin-v2/connections">Connections</Link></div>
    <div className="av2-grid av2-knowledge-layout"><section className="av2-card av2-section"><input aria-label="Rechercher une information" placeholder="Rechercher une information" value={query} onChange={event => setQuery(event.target.value)} /><div className="av2-connections-list">{visible.map(item => <button type="button" className="av2-connected-row" key={item.id} onClick={() => select(item)} aria-pressed={selected.id === item.id}><strong>{item.label}</strong><small>{item.id} · source {item.validationStatus}{stored[item.id] ? ' · copie locale' : ''}</small></button>)}{!visible.length && <p>Aucune information correspondante.</p>}</div></section>
    <section className="av2-card av2-section"><h2>{selected.label}</h2><p><code>{selected.id}</code> · statut de la source : <strong>{selected.validationStatus}</strong></p><p>{selected.note || 'Aucune note de provenance supplémentaire.'}</p><p>Source : {selected.provenance?.path ? <Link to={`/admin-v2/documents?doc=${encodeURIComponent(selected.provenance.path)}`}>{selected.provenance.path}{selected.provenance.heading ? ` · ${selected.provenance.heading}` : ''}</Link> : 'aucune source canonique identifiée'} · date source : {selected.sourceDate || 'non indiquée'}</p><p>Modules consommateurs ou concernés : {selected.consumers.join(' · ')}</p><label>Copie de travail<textarea className="av2-knowledge-editor" value={content} onChange={event => { setContent(event.target.value); shared.markUnsaved(selected.id); }} placeholder="Aucun contenu source documenté. Ajouter une note identifiée comme brouillon." /></label><label>Statut de la copie locale<select value={validationStatus} onChange={event => { setValidationStatus(event.target.value); shared.markUnsaved(selected.id); }}><option>Brouillon</option><option>À vérifier</option><option>Validé par un responsable</option></select></label><p><button onClick={save}>Enregistrer une version locale</button> · Synchronisation : <strong>{shared.itemStates[`${sharedKind}:${encodeURIComponent(selected.id)}`] || 'stockage local uniquement'}</strong> {shared.enabled && saved && <button type="button" onClick={publish}>Partager cette copie</button>}</p>{error && <p role="alert">{error}</p>}{shared.error && <p role="alert">{shared.error}</p>}<AdminV2WorkspaceConflict shared={shared} kind={sharedKind} legacyId={selected.id} data={sharedData} /><small>La copie locale ne remplace jamais le Markdown canonique. Le partage reste désactivé tant que le backend n’est pas validé.</small><h3>Historique local · {saved?.versions?.length || 0} version(s)</h3>{[...(saved?.versions || [])].reverse().map((version, index) => <details key={version.id}><summary>Version {saved.versions.length - index} · {new Date(version.updatedAt).toLocaleString('fr-FR')} · {version.author} · {version.validationStatus}</summary><pre className="av2-knowledge-version">{version.content || 'Contenu vide'}</pre><button onClick={() => restore(version)}>Charger dans l’éditeur</button></details>)}{!saved?.versions?.length && <p>Aucune version locale enregistrée.</p>}{shared.enabled && <div><h3>Copies partagées · {sharedKind}</h3><button type="button" onClick={shared.load}>Charger les copies partagées</button><p>État : {shared.status}</p>{shared.records.map(record => <p key={record.id}>{record.legacyId} · version {record.version} · {record.updatedAt || 'date inconnue'} {stored[record.legacyId] ? '· copie locale présente' : <button type="button" onClick={() => copyShared(record)}>Copier localement</button>}</p>)}</div>}</section></div>
  </div>;
}
