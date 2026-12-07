import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { investorStatuses } from './AdminInvestorCrmPage.jsx';
import { useWorkspaceCollection } from '../services/adminV2/useWorkspaceCollection.js';
import AdminV2WorkspaceConflict from './AdminV2WorkspaceConflict.jsx';
import { useAdminV2Permissions } from '../context/AdminV2PermissionContext.jsx';
import { canEditAdminV2Workspace } from '../services/adminV2/permissions.js';

const storageKey = 'vuvio-admin-v2-investor-crm';
const blank = { name: '', organization: '', email: '', status: 'À qualifier', notes: '', nextAction: '', dueDate: '' };
const read = () => { try { const data = JSON.parse(localStorage.getItem(storageKey)); return Array.isArray(data) ? data : []; } catch { return []; } };
const sharedData = item => { const { id, ...data } = item; return data; };

export default function AdminV2Investors() {
  const canEdit = canEditAdminV2Workspace(useAdminV2Permissions(), 'investors');
  const shared = useWorkspaceCollection('investor');
  const [contacts, setContacts] = useState(read);
  const [draft, setDraft] = useState(blank);
  const [selected, setSelected] = useState(null);
  const [event, setEvent] = useState('');
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('all');
  useEffect(() => { localStorage.setItem(storageKey, JSON.stringify(contacts)); }, [contacts]);
  const update = (id, patch) => { if (!canEdit) return; shared.markUnsaved(id); setContacts(current => current.map(item => item.id === id ? { ...item, ...patch, updatedAt: new Date().toISOString() } : item)); };
  const add = e => { e.preventDefault(); if (!canEdit || !draft.name.trim()) return; const id = crypto.randomUUID(); setContacts(current => [{ ...draft, id, name: draft.name.trim(), createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(), history: [] }, ...current]); setDraft(blank); setSelected(id); };
  const addEvent = e => { e.preventDefault(); if (!canEdit || !event.trim() || !selected) return; const contact = contacts.find(item => item.id === selected); update(selected, { history: [{ id: crypto.randomUUID(), date: new Date().toISOString(), text: event.trim() }, ...(contact?.history || [])] }); setEvent(''); };
  const visible = useMemo(() => contacts.filter(item => (status === 'all' || item.status === status) && [item.name, item.organization, item.email, item.notes].join(' ').toLocaleLowerCase().includes(search.trim().toLocaleLowerCase())), [contacts, search, status]);
  const current = contacts.find(item => item.id === selected);
  const publish = () => { if (current) shared.publish(current.id, sharedData(current)); };
  const copyShared = record => {
    if (contacts.some(item => item.id === record.legacyId)) return;
    setContacts(items => [{ ...record.data, id: record.legacyId }, ...items]);
    setSelected(record.legacyId);
  };

  return <div className="av2-investors"><div className="av2-heading"><div><h1>Investisseurs</h1><p>Contacts locaux dans ce navigateur · partage {shared.enabled ? 'disponible sur demande' : 'non activé'} · aucun prospect du brief n’est présenté comme contact établi</p></div><Link to="/admin-v2/funding">Financement</Link></div>
    <div className="av2-grid av2-kpis"><div className="av2-card av2-kpi"><span>Contacts suivis</span><strong>{contacts.length}</strong><small>Registre local</small></div><div className="av2-card av2-kpi"><span>Actions prévues</span><strong>{contacts.filter(item => item.nextAction).length}</strong><small>Prochaines actions renseignées</small></div></div>
    <form className="av2-card av2-section av2-investor-form" onSubmit={add}><fieldset disabled={!canEdit}><h2>Ajouter un contact</h2><input aria-label="Nom du contact" placeholder="Nom du contact" required value={draft.name} onChange={e => setDraft({ ...draft, name: e.target.value })} /><input aria-label="Organisation" placeholder="Organisation" value={draft.organization} onChange={e => setDraft({ ...draft, organization: e.target.value })} /><input aria-label="Email" type="email" placeholder="Email" value={draft.email} onChange={e => setDraft({ ...draft, email: e.target.value })} /><button type="submit">Ajouter</button></fieldset></form>
    <div className="av2-card av2-section"><div className="av2-connections-filters"><input aria-label="Rechercher un investisseur" placeholder="Contact ou organisation" value={search} onChange={e => setSearch(e.target.value)} /><select aria-label="Filtrer par statut" value={status} onChange={e => setStatus(e.target.value)}><option value="all">Tous les statuts</option>{investorStatuses.map(item => <option key={item}>{item}</option>)}</select></div><div className="av2-connections-list">{visible.map(item => <button key={item.id} type="button" className="av2-connected-row" onClick={() => setSelected(item.id)}><strong>{item.name}</strong><span>{item.organization || 'Organisation non renseignée'} · {item.status}</span><small>{item.nextAction ? `Prochaine action : ${item.nextAction}${item.dueDate ? ` · ${item.dueDate}` : ''}` : 'Aucune action renseignée'}</small></button>)}{!visible.length && <p>Aucun contact ne correspond aux filtres.</p>}</div></div>
    {current && <section className="av2-card av2-section"><div className="av2-heading"><div><h2>{current.name}</h2><p>{current.organization || 'Organisation non renseignée'}</p></div><button onClick={() => setSelected(null)}>Fermer</button></div><fieldset className="av2-investor-form" disabled={!canEdit}><label>Statut<select value={current.status} onChange={e => update(current.id, { status: e.target.value })}>{investorStatuses.map(item => <option key={item}>{item}</option>)}</select></label><label>Organisation<input value={current.organization} onChange={e => update(current.id, { organization: e.target.value })} /></label><label>Email<input type="email" value={current.email} onChange={e => update(current.id, { email: e.target.value })} /></label><label>Prochaine action<input value={current.nextAction} onChange={e => update(current.id, { nextAction: e.target.value })} /></label><label>Échéance<input type="date" value={current.dueDate} onChange={e => update(current.id, { dueDate: e.target.value })} /></label><label>Notes<textarea value={current.notes} onChange={e => update(current.id, { notes: e.target.value })} /></label></fieldset><h3>Historique</h3><form className="av2-investor-form" onSubmit={addEvent}><fieldset disabled={!canEdit}><input aria-label="Ajouter un événement" placeholder="Échange, rendez-vous ou relance" value={event} onChange={e => setEvent(e.target.value)} /><button type="submit">Enregistrer</button></fieldset></form>{current.history?.map(item => <p key={item.id}>{new Date(item.date).toLocaleString('fr-FR')} · {item.text}</p>)}<p>Synchronisation : <strong>{shared.itemStates[`investor:${encodeURIComponent(current.id)}`] || 'stockage local uniquement'}</strong> {shared.enabled && canEdit && <button type="button" onClick={publish}>Partager cette fiche</button>}</p><p><Link to="/admin-v2/funding">Démarche de financement</Link> · <Link to="/admin/investor-crm">Brief CRM existant</Link></p></section>}
    {current && canEdit && <AdminV2WorkspaceConflict shared={shared} kind="investor" legacyId={current.id} data={sharedData(current)} />}
    {current && shared.enabled && <section className="av2-card av2-section"><h3>Historique partagé</h3><button type="button" onClick={() => shared.loadHistory(current.id)}>Charger les versions serveur</button>{shared.history[`investor:${encodeURIComponent(current.id)}`]?.versions.map(version => <details key={version.version}><summary>Version {version.version} · {version.at} · {version.authorUid}</summary><pre>{JSON.stringify(version.data, null, 2)}</pre></details>)}</section>}
    <section className="av2-card av2-section"><h2>Fiches partagées</h2><p>{shared.enabled ? 'Lecture sur demande ; les fiches locales ne sont jamais transférées automatiquement.' : 'Backend partagé non activé. Les fiches ci-dessus restent uniquement sur cet appareil.'}</p>{shared.enabled && <><button type="button" onClick={shared.load}>Charger les fiches partagées</button><p>État : {shared.status}</p>{shared.error && <p role="alert">{shared.error}</p>}<div className="av2-connections-list">{shared.records.map(record => <article className="av2-connected-row" key={record.id}><strong>{record.data?.name || record.legacyId}</strong><small>Version {record.version} · modifié le {record.updatedAt || 'date inconnue'} · par {record.updatedBy || 'auteur inconnu'}</small><button type="button" disabled={!canEdit || contacts.some(item => item.id === record.legacyId)} onClick={() => copyShared(record)}>{contacts.some(item => item.id === record.legacyId) ? 'Brouillon local déjà présent' : 'Copier dans un brouillon local'}</button></article>)}</div></>}</section>
  </div>;
}
