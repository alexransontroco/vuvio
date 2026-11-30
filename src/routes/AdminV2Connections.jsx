import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { deriveTraction, loadTractionSources } from '../services/adminV2/traction.js';
import { loadFinancialData } from '../services/adminV2/finance.js';
import { listStrategicRecords } from '../services/adminV2/knowledge.js';
import { buildConnectionRows } from '../services/adminV2/connections.js';
import factorySource from '../data/adminV2PitchFactory.json';
import incoSource from '../data/adminV2Pitch.json';

function localDecks() {
  return Object.fromEntries(['master', 'inco', 'ft10', 'ft20'].map(id => {
    let slides = id === 'inco' ? incoSource.inco : factorySource[id];
    try { const saved = JSON.parse(localStorage.getItem(`vuvio-admin-v2-${id}-working-copy`)); if (Array.isArray(saved) && saved.length) slides = saved; } catch { /* Keep the source deck. */ }
    return [id, slides.map((slide, index) => ({ ...slide, id: slide.id || `${id}-${slide.number || index + 1}` }))];
  }));
}

export default function AdminV2Connections() {
  const { user } = useAuth();
  const [state, setState] = useState({ status: 'loading', sources: {}, metrics: {}, finance: { status: 'loading', indicators: {} } });
  const [decks, setDecks] = useState(localDecks);
  useEffect(() => {
    let live = true;
    Promise.all([
      loadTractionSources({ ids: ['visitorActivity', 'websiteStats', 'analyticsEvents', 'users', 'waitlist'], waitlistPeriod: 'all' }),
      loadFinancialData(user),
    ]).then(([sources, finance]) => { if (live) setState({ status: 'ready', sources, metrics: deriveTraction(sources, { periodDays: null }), finance }); });
    return () => { live = false; };
  }, [user?.uid]);
  const rows = buildConnectionRows({ decks, metrics: state.metrics, finance: state.finance.indicators, strategic: listStrategicRecords(), sourceStates: state.sources, financialStatus: state.finance.status });
  const sourceCards = [
    ...Object.values(state.sources).map(source => ({ id: source.id, status: source.status === 'error' ? source.error?.permission ? 'Permission refusée' : 'Source indisponible' : 'Connecté', date: source.asOf, detail: source.error?.message || source.provenance })),
    { id: 'Documents Markdown', status: 'Connecté', date: null, detail: 'Registre stratégique · fichiers du dépôt' },
    { id: 'Google Sheets / cache Firestore', status: state.finance.status, date: state.finance.lastSync, detail: state.finance.error || 'API Admin financière · adminFinancialData/forecast' },
  ];
  return <><div className="av2-heading"><div><h1>Connections</h1><p>Sources, informations et consommateurs réellement reliés à Admin V2</p></div><button onClick={() => setDecks(localDecks())}>Relire les brouillons locaux</button></div><div className="av2-grid av2-connections-sources">{sourceCards.map(source => <article className="av2-card av2-section" key={source.id}><h2>{source.id}</h2><p><strong>{source.status}</strong></p><small>{source.detail || 'Aucune précision'} · dernière lecture : {source.date || 'non indiquée'}</small></article>)}</div><section className="av2-card av2-section"><h2>Informations et usages</h2><p>Une ligne correspond à une source présente dans le service commun ou à une référence enregistrée dans un deck local. Les valeurs financières absentes et les permissions refusées restent signalées.</p><div className="av2-connections-list">{rows.map(row => <article className="av2-connected-row" key={row.id}><h3>{row.label} <small>· {row.id}</small></h3><p>État : <strong>{row.status}</strong> · validation : {row.validationStatus}{row.value != null ? ` · valeur : ${row.value}` : ''}</p><small>Provenance : {row.source} · date : {row.date || 'non indiquée'}</small>{row.error && <p>{row.error}</p>}<p>Modules : {row.modules.length ? row.modules.join(' · ') : 'aucun consommateur module'}</p><div>Slides : {row.slides.length ? row.slides.map((slide, index) => <span key={`${slide.slideId}-${index}`}><Link to={slide.href}>{slide.label}</Link>{index < row.slides.length - 1 ? ' · ' : ''}</span>) : 'aucune référence de slide'}</div></article>)}</div></section></>;
}
