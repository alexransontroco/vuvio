import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { createWorkspaceTransport, sharedWorkspaceEnabled } from '../services/adminV2/sharedWorkspace.js';

const read = key => { try { return JSON.parse(localStorage.getItem(key)); } catch { return null; } };
const localSnapshot = () => {
  const investors = read('vuvio-admin-v2-investor-crm');
  const roadmap = read('vuvio-admin-v2-roadmap-tracking');
  const experiments = read('vuvio-admin-v2-experiments-tracking');
  const knowledge = read('vuvio-admin-v2-knowledge-drafts-v1');
  return {
    investors: Array.isArray(investors) ? investors : [],
    roadmap: roadmap && typeof roadmap === 'object' && !Array.isArray(roadmap) ? Object.values(roadmap) : [],
    experiments: experiments && typeof experiments === 'object' && !Array.isArray(experiments) ? Object.values(experiments) : [],
    knowledge: knowledge && typeof knowledge === 'object' && !Array.isArray(knowledge) ? knowledge : {},
  };
};
const summarize = (snapshot, uid) => {
  if (Array.isArray(snapshot)) {
    const kind = name => snapshot.filter(item => item.kind === name);
    return [
      ['Mes prochaines actions', kind('action').filter(item => item.ownerUid === uid && !item.data?.completedAt).length, '/admin-v2/roadmap'],
      ['Actions attribuées', kind('action').filter(item => item.ownerUid && item.ownerUid !== uid && !item.data?.completedAt).length, '/admin-v2/roadmap'],
      ['Échéances', snapshot.filter(item => item.dueDate && item.dueDate >= new Date().toISOString().slice(0, 10)).length, '/admin-v2/roadmap'],
      ['Décisions récentes', kind('decision').length, '/admin-v2/decisions'],
      ['Hypothèses à valider', kind('hypothesis').filter(item => item.status !== 'Validé').length, '/admin-v2/hypotheses'],
      ['Expérimentations en cours', kind('experiment').filter(item => item.status === 'En cours').length, '/admin-v2/experiments'],
      ['Relances investisseurs', kind('investor').filter(item => item.data?.nextAction).length, '/admin-v2/investors'],
      ['Knowledge Hub modifié', kind('knowledge').length, '/admin-v2/knowledge'],
      ['Blocages produit', kind('roadmap').filter(item => item.data?.blocker).length, '/admin-v2/roadmap'],
    ];
  }
  return [
    ['Relances investisseurs locales', snapshot.investors.filter(item => item.nextAction).length, '/admin-v2/investors'],
    ['Échéances locales', snapshot.investors.filter(item => item.dueDate).length, '/admin-v2/investors'],
    ['Expérimentations en cours', snapshot.experiments.filter(item => item.status === 'En cours').length, '/admin-v2/experiments'],
    ['Décisions avec copie locale', Number(Boolean(snapshot.knowledge['strategy.decisions'])), '/admin-v2/decisions'],
    ['Hypothèses avec copie locale', Number(Boolean(snapshot.knowledge['strategy.assumptions'])), '/admin-v2/hypotheses'],
    ['Copies Knowledge Hub', Object.keys(snapshot.knowledge).length, '/admin-v2/knowledge'],
    ['Blocages produit locaux', snapshot.roadmap.filter(item => item.blocker).length, '/admin-v2/roadmap'],
  ];
};

export default function AdminV2WorkspaceOverview() {
  const { user } = useAuth();
  const [local, setLocal] = useState(localSnapshot);
  const [shared, setShared] = useState(null);
  const [state, setState] = useState(sharedWorkspaceEnabled ? 'not-checked' : 'local-only');
  const loadShared = async () => {
    setState('loading');
    try {
      const transport = createWorkspaceTransport(user);
      const kinds = ['action', 'decision', 'hypothesis', 'experiment', 'investor', 'knowledge', 'roadmap'];
      const pages = await Promise.all(kinds.map(kind => transport.list(kind)));
      setShared(pages.flatMap(page => page.records));
      setState(pages.some(page => page.nextCursor) ? 'partial' : 'ready');
    } catch { setState('error'); }
  };
  const rows = summarize(shared || local, user?.uid);
  return <section className="av2-card av2-section av2-workspace-overview"><div className="av2-heading"><div><h2>Espace de pilotage</h2><p>{shared ? 'Registres partagés · lecture sur demande' : 'Projection des registres locaux existants · aucune donnée synchronisée'}</p></div><div><button type="button" onClick={() => setLocal(localSnapshot())}>Relire le local</button> {sharedWorkspaceEnabled && <button type="button" onClick={loadShared} disabled={state === 'loading'}>Charger le partagé</button>}</div></div><p>État : <strong>{state}</strong>. Les listes locales ci-dessous ne prouvent pas une attribution à un collaborateur. {state === 'partial' && 'Première page seulement pour au moins un registre.'}{state === 'error' && 'Lecture partagée impossible ; données locales préservées.'}</p><div className="av2-grid av2-kpis">{rows.map(([label, count, href]) => <Link className="av2-card av2-kpi" key={label} to={href}><span>{label}</span><strong>{count}</strong><small>Ouvrir le registre source</small></Link>)}</div></section>;
}
