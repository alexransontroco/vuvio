import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Clock3, Maximize2, Mic2, Plus, Trash2, X } from 'lucide-react';
import { collection, getCountFromServer, getDocs, limit, orderBy, query } from 'firebase/firestore';
import { db } from '../firebase.js';
import pitchSource from '../data/adminV2Pitch.json';
import { fetchWaitlistMetrics } from './AdminV2Waitlist.jsx';

const decks = [
  { id: 'v3', title: 'Pitch Deck V3 original', audience: 'Référence', status: 'Archive à vérifier', duration: null, slides: null, source: 'Actif original à rapprocher' },
  { id: 'master', title: 'Master Deck', audience: 'Bibliothèque interne', status: 'Structure documentée', duration: null, slides: null, source: '07-MASTER-DECK-STRUCTURE.md' },
  { id: 'inco', title: 'INCO · 5 minutes', audience: 'Jury INCO', status: 'Script en brouillon', duration: '5 min', slides: 9, source: 'PITCH-INCO-5MIN.md', ready: true },
  { id: 'ft10', title: 'French Tech · 10 minutes', audience: 'Jury French Tech', status: 'Storyboard', duration: '10 min', slides: 12, source: 'PITCH-FRENCH-TECH-STORYBOARD.md' },
  { id: 'ft20', title: 'French Tech · 20 minutes', audience: 'Jury French Tech', status: 'Storyboard', duration: '20 min', slides: 18, source: 'PITCH-FRENCH-TECH-STORYBOARD.md' },
  { id: 'investor', title: 'Investor Deck', audience: 'Investisseurs', status: 'À confirmer', duration: null, slides: null, source: 'Pitch archive à rapprocher' },
  { id: 'institutional', title: 'Institutional Funding Deck', audience: 'Financeurs', status: 'À produire', duration: null, slides: null, source: 'Matrice des versions' },
  { id: 'partner', title: 'Partner Deck', audience: 'Partenaires', status: 'À produire', duration: null, slides: null, source: 'Matrice des versions' },
];
const storeKey = 'vuvio-admin-v2-inco-working-copy';
const historyKey = 'vuvio-admin-v2-inco-rehearsals';
const seconds = value => { const [m, s] = String(value || '0:00').split(':').map(Number); return (m || 0) * 60 + (s || 0); };
const format = n => `${String(Math.floor(n / 60)).padStart(2, '0')}:${String(n % 60).padStart(2, '0')}`;
const formatSnapshotAt = value => new Date(value).toLocaleString('fr-FR', { dateStyle: 'medium', timeStyle: 'short' });

async function loadTractionSnapshot() {
  const [visitorSnap, eventSnap, usersCount, waitlistResult] = await Promise.all([
    getDocs(query(collection(db, 'visitorActivity'), orderBy('lastSeenAt', 'desc'), limit(2000))),
    getDocs(query(collection(db, 'analyticsEvents'), orderBy('timestamp', 'desc'), limit(10000))),
    getCountFromServer(collection(db, 'users')),
    fetchWaitlistMetrics('all').then(data => ({ data })).catch(error => ({ error: error.message })),
  ]);
  const events = eventSnap.docs.map(doc => doc.data());
  const productionIds = new Set(events.filter(event => event.environment === 'production').map(event => event.anonymousId).filter(Boolean));
  const visitors = visitorSnap.docs.map(doc => doc.data()).filter(visitor => productionIds.has(visitor.anonymousId));
  const cutoff = Date.now() - 30 * 86400000;
  const activeUserIds = new Set(events.filter(event => event.environment === 'production' && event.timestamp?.toDate?.()?.getTime() >= cutoff).map(event => event.userId).filter(Boolean));
  return {
    asOf: new Date().toISOString(),
    visitors: visitors.length,
    accounts: usersCount.data().count,
    activeUsers30d: activeUserIds.size,
    creators: null,
    waitlist: waitlistResult.data?.total ?? null,
    waitlistError: waitlistResult.error,
    eventsProduction: events.filter(event => event.environment === 'production').length,
    eventsDevelopment: events.filter(event => event.environment === 'development').length,
    eventsFetched: events.length,
    eventsLimit: 10000,
    profilesFetched: visitorSnap.size,
    profilesLimit: 2000,
    environment: 'production',
    visitorSource: 'visitorActivity anonymized by anonymousId, attributed to production through analyticsEvents',
    accountNote: 'users document count; test account classification unavailable',
    activeUserNote: 'distinct userId with a tracked production event in trailing 30 days',
  };
}

function tractionCopy(snapshot) {
  return [
    `Traction snapshot — référence ${formatSnapshotAt(snapshot.asOf)}`,
    `Visiteurs uniques anonymes — Production · All Time : ${snapshot.visitors} (visitorActivity attribué via analyticsEvents; ${snapshot.profilesFetched}/${snapshot.profilesLimit} profils max et ${snapshot.eventsFetched}/${snapshot.eventsLimit} événements max lus)`,
    `Profils comptes — collection users, tous environnements : ${snapshot.accounts} — classification des comptes de test indisponible`,
    `Utilisateurs actifs — Production · 30 derniers jours : ${snapshot.activeUsers30d} — distinct userId avec événement suivi`,
    `Créateurs actifs : ${snapshot.creators ?? 'indisponible — source/critère à valider'}`,
    `Emails saisis sur la landing et actuellement présents dans launchWaitlist : ${snapshot.waitlist ?? `indisponible — ${snapshot.waitlistError || 'API Admin indisponible'}`}`,
    `Événements Analytics lus — Production : ${snapshot.eventsProduction} · Développement : ${snapshot.eventsDevelopment} — événements, pas des personnes`,
  ].join('\n');
}

function useWorkingSlides() {
  const [slides, setSlides] = useState(() => { try { return JSON.parse(localStorage.getItem(storeKey)) || pitchSource.inco; } catch { return pitchSource.inco; } });
  useEffect(() => localStorage.setItem(storeKey, JSON.stringify(slides)), [slides]);
  return [slides, setSlides];
}

function Slide({ slide, index, total }) { return <div className="av2-slide"><span>VUVIO / INCO · BROUILLON À VALIDER</span><div><strong>{slide.title}</strong><p>{slide.script?.split(/[.!?]/)[0] || 'Contenu à compléter'}.</p></div><small>{String(index + 1).padStart(2, '0')} / {String(total).padStart(2, '0')}</small></div>; }

function TractionReference() {
  const [state, setState] = useState(null);
  useEffect(() => { let active = true; loadTractionSnapshot().then(data => { if (active) setState({ data }); }).catch(error => { if (active) setState({ error: error.message }); }); return () => { active = false; }; }, []);
  const copy = () => { if (state?.data) navigator.clipboard?.writeText(tractionCopy(state.data)); };
  const data = state?.data;
  return <section className="av2-pitch-traction"><div><strong>Snapshot de traction · {data ? formatSnapshotAt(data.asOf) : 'chargement'}</strong><span>{data ? `${data.visitors} visiteurs anonymes · Production / All Time · ${data.accounts} profils comptes · tous environnements · ${data.activeUsers30d} actifs / 30 j · Production · ${data.waitlist ?? 'waitlist indisponible'} emails conservés dans launchWaitlist` : state?.error || 'Chargement des sources Analytics et Waitlist'}</span><small>Référence : {data?.eventsFetched ?? '—'} événements lus (limite {data?.eventsLimit ?? 10000}) et {data?.profilesFetched ?? '—'} profils (limite {data?.profilesLimit ?? 2000}). Waitlist = emails saisis sur la landing encore présents dans Firestore. Comptes de test non classifiés ; créateurs actifs non calculables.</small></div><button onClick={copy} disabled={!data}>Copier le snapshot</button></section>;
}

function Library({ open }) { return <><div className="av2-heading"><div><h1>Pitch Factory</h1><p>Présentations, scripts et contenus stratégiques partagés</p></div><span className="av2-state">Sources · {pitchSource.sourceCommit}</span></div><div className="av2-pitch-note">Les scripts INCO et les plans French Tech proviennent de la branche Pitch Factory. Les présentations non produites restent explicitement signalées.</div><TractionReference /><div className="av2-decks">{decks.map((deck, i) => <article className="av2-deck" key={deck.id}><div className={`av2-deck-cover av2-cover-${i % 3}`}><span>VUVIO</span><strong>{deck.title}</strong><small>{deck.audience}</small></div><div className="av2-deck-body"><div className="av2-deck-title"><h2>{deck.title}</h2><span>{deck.status}</span></div><p>{deck.slides ? `${deck.slides} slides` : 'Slides à confirmer'} · {deck.duration || 'Durée à confirmer'}</p><small>Source : {deck.source}</small><small>Version et validation finale : à confirmer</small><div className="av2-deck-actions">{deck.ready ? <><button onClick={() => open('edit')}>Ouvrir / modifier</button><button onClick={() => open('present')}>Présenter</button><button onClick={() => open('rehearse')}>Répéter</button></> : <span>Présentation non prête · consulter le document source</span>}</div></div></article>)}</div></>; }

function Editor({ slides, setSlides, open }) {
  const [index, setIndex] = useState(0); const [tab, setTab] = useState('Script oral'); const slide = slides[Math.min(index, slides.length - 1)] || slides[0];
  const [traction, setTraction] = useState(null);
  useEffect(() => { let active = true; loadTractionSnapshot().then(data => { if (active) setTraction({ status: 'ready', data }); }).catch(error => { if (active) setTraction({ status: 'error', message: error.message }); }); return () => { active = false; }; }, []);
  const update = (field, value) => setSlides(s => s.map((item, i) => i === index ? { ...item, [field]: value } : item));
  const insertWaitlistTraction = () => { if (!traction?.data) return; const section = tractionCopy(traction.data); update('script', `${slide.script || ''}${slide.script ? '\n\n' : ''}${section}`); };
  const move = delta => { const next = index + delta; if (next < 0 || next >= slides.length) return; const copy = [...slides]; [copy[index], copy[next]] = [copy[next], copy[index]]; setSlides(copy); setIndex(next); };
  const add = () => { setSlides(s => [...s, { number: s.length + 1, title: 'Nouvelle slide', duration: '0:30', script: '', source: 'Copie locale' }]); setIndex(slides.length); };
  const remove = () => { if (slides.length <= 1) return; setSlides(s => s.filter((_, i) => i !== index)); setIndex(Math.max(0, index - 1)); };
  return <><div className="av2-heading"><div><button className="av2-text-button" onClick={() => open('library')}><ArrowLeft size={16} /> Bibliothèque</button><h1>INCO · Préparation</h1><p>Copie de travail locale · source : PITCH-INCO-5MIN.md · brouillon fondateurs</p></div><div className="av2-pitch-top-actions"><button onClick={() => open('present')}><Maximize2 size={15} /> Présenter</button><button onClick={() => open('rehearse')}><Mic2 size={15} /> Répéter</button></div></div><div className="av2-pitch-traction"><div><strong>Snapshot de traction · préparation</strong><span>{traction?.status === 'ready' ? `${traction.data.visitors} visiteurs prod · ${traction.data.accounts} profils comptes · ${traction.data.activeUsers30d} actifs/30j · ${traction.data.waitlist ?? 'waitlist indisponible'} emails landing · au ${new Date(traction.data.asOf).toLocaleDateString('fr-FR')}` : traction?.message || 'Chargement des sources Analytics'}</span><small>La waitlist compte uniquement les adresses email inscrites sur la landing. Le snapshot sépare comptes, actifs, visiteurs, créateurs et événements. Validation fondateur requise.</small></div><button onClick={insertWaitlistTraction} disabled={!traction?.data}>Ajouter le snapshot daté au script</button></div><div className="av2-editor"><div className="av2-thumbs"><div className="av2-card-head"><h2>Slides</h2><button onClick={add} aria-label="Ajouter une slide"><Plus size={16} /></button></div>{slides.map((s, i) => <button key={`${s.title}-${i}`} className={`av2-thumb ${i === index ? 'active' : ''}`} onClick={() => setIndex(i)}><span>{String(i + 1).padStart(2, '0')}</span><strong>{s.title}</strong></button>)}</div><div className="av2-editor-main"><Slide slide={slide} index={index} total={slides.length} /><div className="av2-editor-tabs">{['Script oral', 'Sources', 'Commentaires'].map(t => <button className={tab === t ? 'active' : ''} onClick={() => setTab(t)} key={t}>{t}</button>)}</div>{tab === 'Script oral' ? <textarea aria-label="Script oral" value={slide.script || ''} onChange={e => update('script', e.target.value)} /> : tab === 'Sources' ? <div className="av2-editor-info">{slide.source || 'Source à préciser'} · commit {pitchSource.sourceCommit}</div> : <div className="av2-editor-info">Commentaires et validation partagée : non connectés. Utiliser le questionnaire fondateurs avant diffusion.</div>}</div><div className="av2-properties"><h2>Propriétés</h2><label>Titre<input value={slide.title} onChange={e => update('title', e.target.value)} /></label><label>Durée cible<input value={slide.duration || ''} onChange={e => update('duration', e.target.value)} /></label><div className="av2-property-actions"><button onClick={() => move(-1)} disabled={index === 0}><ArrowUp size={14} /> Monter</button><button onClick={() => move(1)} disabled={index === slides.length - 1}><ArrowDown size={14} /> Descendre</button><button onClick={remove} disabled={slides.length <= 1}><Trash2 size={14} /> Supprimer</button></div><div className="av2-pitch-note">Les modifications sont enregistrées uniquement dans ce navigateur. Aucun document de référence n’est modifié.</div><p>Statut : <strong>à valider</strong></p><p>Exports PDF / PowerPoint : indisponibles.</p></div></div></>;
}

function Presenter({ slides, close }) {
  const [index, setIndex] = useState(0);
  useEffect(() => { const onKey = e => { if (e.key === 'Escape') close(); if (e.key === 'ArrowRight') setIndex(i => Math.min(slides.length - 1, i + 1)); if (e.key === 'ArrowLeft') setIndex(i => Math.max(0, i - 1)); }; document.addEventListener('keydown', onKey); return () => document.removeEventListener('keydown', onKey); }, [close, slides.length]);
  const fullscreen = () => document.querySelector('.av2-presentation')?.requestFullscreen?.().catch(() => {});
  return <div className="av2-presentation"><button className="av2-present-close" onClick={close} aria-label="Fermer"><X size={22} /></button><button className="av2-present-full" onClick={fullscreen}><Maximize2 size={16} /> Plein écran</button><div className="av2-present-stage"><Slide slide={slides[index]} index={index} total={slides.length} /></div><div className="av2-present-controls"><button onClick={() => setIndex(i => Math.max(0, i - 1))} disabled={index === 0}><ArrowLeft size={18} /></button><span>{index + 1} / {slides.length}</span><button onClick={() => setIndex(i => Math.min(slides.length - 1, i + 1))} disabled={index === slides.length - 1}><ArrowRight size={18} /></button></div></div>;
}

function Rehearsal({ slides, close }) {
  const [index, setIndex] = useState(0), [elapsed, setElapsed] = useState(0), [perSlide, setPerSlide] = useState({}), [running, setRunning] = useState(false), [finished, setFinished] = useState(false);
  const [history, setHistory] = useState(() => { try { return JSON.parse(localStorage.getItem(historyKey)) || []; } catch { return []; } });
  useEffect(() => { if (!running) return; const timer = setInterval(() => { setElapsed(n => n + 1); setPerSlide(s => ({ ...s, [index]: (s[index] || 0) + 1 })); }, 1000); return () => clearInterval(timer); }, [running, index]);
  const finish = () => { setRunning(false); setFinished(true); const record = { date: new Date().toISOString(), seconds: elapsed, perSlide }; const next = [record, ...history].slice(0, 20); setHistory(next); localStorage.setItem(historyKey, JSON.stringify(next)); };
  const target = seconds(slides[index].duration);
  return <><div className="av2-heading"><div><button className="av2-text-button" onClick={close}><ArrowLeft size={16} /> Bibliothèque</button><h1>Répétition · INCO</h1><p>Temps cible du script source : 05:00 · session stockée localement</p></div><div className="av2-rehearsal-time"><Clock3 size={18} /> {format(elapsed)}</div></div><div className="av2-rehearsal"><div><Slide slide={slides[index]} index={index} total={slides.length} /><div className="av2-present-controls"><button onClick={() => setIndex(i => Math.max(0, i - 1))} disabled={index === 0}><ArrowLeft size={18} /></button><span>Slide {index + 1} / {slides.length}</span><button onClick={() => setIndex(i => Math.min(slides.length - 1, i + 1))} disabled={index === slides.length - 1}><ArrowRight size={18} /></button></div></div><aside className="av2-rehearsal-panel"><h2>Script oral</h2><p>{slides[index].script || 'Script à compléter.'}</p><div className="av2-rehearsal-stats"><span>Cette slide : {format(perSlide[index] || 0)}</span><span>Cible : {slides[index].duration || '—'}</span><strong className={(perSlide[index] || 0) > target ? 'over' : ''}>{(perSlide[index] || 0) > target ? 'Temps cible dépassé' : 'Dans le temps cible'}</strong></div><div className="av2-rehearsal-actions"><button onClick={() => setRunning(v => !v)}>{running ? 'Pause' : 'Démarrer'}</button><button onClick={finish} disabled={finished}>Terminer et enregistrer</button></div></aside></div>{finished && <div className="av2-card av2-rehearsal-summary"><h2>Résumé</h2><p>Durée réelle : {format(elapsed)} · cible : 05:00 · écart : {elapsed >= 300 ? '+' : '−'}{format(Math.abs(elapsed - 300))}</p><p>Les durées par slide sont conservées dans l’historique local.</p></div>}<div className="av2-card av2-rehearsal-summary"><h2>Historique local</h2>{history.length ? history.map((h, i) => <p key={i}>{new Date(h.date).toLocaleString('fr-FR')} · {format(h.seconds)}</p>) : <p>Aucune répétition terminée.</p>}</div></>;
}

export default function AdminV2Pitch() {
  const location = useLocation(), navigate = useNavigate(); const mode = location.pathname.split('/')[4] || 'library';
  const [slides, setSlides] = useWorkingSlides();
  const open = next => navigate(next === 'library' ? '/admin-v2/pitch' : `/admin-v2/pitch/inco/${next}`);
  const close = () => open('library');
  return mode === 'edit' ? <Editor slides={slides} setSlides={setSlides} open={open} /> : mode === 'present' ? <Presenter slides={slides} close={close} /> : mode === 'rehearse' ? <Rehearsal slides={slides} close={close} /> : <Library open={open} />;
}
