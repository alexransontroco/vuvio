import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { loadFinancialData, syncFinancialData } from '../services/adminV2/finance.js';
import { SheetTable } from './AdminBusinessPage.jsx';
import { useAdminV2Permissions } from '../context/AdminV2PermissionContext.jsx';

const years = ['2027', '2028', '2029'];
const metrics = ['revenue', 'netResult', 'closingCash', 'fundingNeed'];
const label = { revenue: "Chiffre d'affaires", netResult: 'Résultat net', closingCash: 'Trésorerie de clôture', fundingNeed: 'Besoin de financement additionnel' };

function ForecastChart({ indicators }) {
  const series = years.flatMap(year => ['revenue', 'netResult'].map(key => indicators[`finance.${key}.${year}`]).filter(item => item?.numericValue != null));
  if (!series.length) return <p>Aucune série chiffrée disponible.</p>;
  const max = Math.max(1, ...series.map(item => Math.abs(item.numericValue)));
  return <div className="av2-card av2-section"><h2>Chiffre d’affaires et résultat net · prévisions</h2>{series.map(item => <div className="av2-forecast-bar" key={item.id}><span>{item.label} · {item.year}</span><div className="av2-forecast-track"><i style={{ width: `${Math.max(1, Math.abs(item.numericValue) / max * 100)}%`, background: item.numericValue < 0 ? '#e18888' : '#5be2e3' }} /></div><strong>{item.value}</strong></div>)}</div>;
}

export default function AdminV2Finance({ funding = false }) {
  const permissions = useAdminV2Permissions();
  const { user } = useAuth();
  const [state, setState] = useState({ status: 'loading', indicators: {}, data: null });
  const [year, setYear] = useState('2027');
  const [syncing, setSyncing] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => { let active = true; loadFinancialData(user).then(result => { if (active) setState(result); }); return () => { active = false; }; }, [user?.uid]);
  const sync = async () => {
    setSyncing(true); setError('');
    try { setState(await syncFinancialData(user)); }
    catch (cause) { setError(cause.message || 'Synchronisation impossible.'); }
    finally { setSyncing(false); }
  };
  const selected = metrics.map(key => state.indicators[`finance.${key}.${year}`]).filter(Boolean);
  return <div className="av2-finance">
    <div className="av2-heading"><div><h1>{funding ? 'Financement' : 'Business Plan'}</h1><p>Prévisionnel Google Sheets · cache Firestore · aucune valeur réalisée déduite des prévisions</p></div>{permissions.sensitiveAdmin && <div><button onClick={sync} disabled={syncing}>{syncing ? 'Synchronisation…' : 'Sync Now'}</button></div>}</div>
    <p>Dernière synchronisation : {state.lastSync ? new Date(state.lastSync).toLocaleString('fr-FR') : 'inconnue'} · scénario : {state.scenario || 'non indiqué'} · état : {state.status}</p>
    {(error || state.error) && <p role="alert" className="av2-analytics-error">{error || state.error}</p>}
    <div className="av2-period">{years.map(option => <button key={option} className={year === option ? 'active' : ''} onClick={() => setYear(option)}>{option}</button>)}</div>
    <div className="av2-grid av2-kpis">{selected.map(item => <article className="av2-card av2-kpi" key={item.id}><span>{item.label} · {item.year}</span><strong>{item.value}</strong><small>Prévision · {item.provenance} · synchro {item.lastSync ? new Date(item.lastSync).toLocaleString('fr-FR') : 'inconnue'}</small></article>)}</div>
    {funding && <p><Link to="/admin-v2/investors">Suivre les investisseurs</Link> · <Link to="/admin-v2/documents">Documents de financement</Link></p>}
    <ForecastChart indicators={state.indicators} />
    {state.data?.costs && <div className="av2-card av2-section"><SheetTable title="Coûts unitaires · prévisions" sheetData={state.data.costs} /></div>}
    {state.data?.cashflow && <div className="av2-card av2-section"><SheetTable title="Trésorerie · prévisions" sheetData={state.data.cashflow} /></div>}
    <p><a href="https://docs.google.com/spreadsheets/d/1EUZoBWJPwiBJ0jwYGgRBHcXwvurTz24-Uhb-RYM1c74/edit" target="_blank" rel="noreferrer">Ouvrir le classeur source</a> · <Link to={funding ? '/admin-v2/business' : '/admin-v2/funding'}>{funding ? 'Business Plan' : 'Financement'}</Link></p>
  </div>;
}
