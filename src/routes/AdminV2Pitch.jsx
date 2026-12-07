import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Clock3, Maximize2, Mic2, Plus, Trash2, X } from 'lucide-react';
import { deriveTraction, loadTractionSources } from '../services/adminV2/traction.js';
import { loadFinancialData } from '../services/adminV2/finance.js';
import { createPitchSnapshot, getPitchReferences, referenceKind, resolvePitchSlide, strategicOptions, withPitchReferences } from '../services/adminV2/pitchConnections.js';
import { useAuth } from '../context/AuthContext.jsx';
import incoSource from '../data/adminV2Pitch.json';
import factorySource from '../data/adminV2PitchFactory.json';

const decks = [
  { id: 'v3', title: 'Pitch Deck V3 original', audience: 'Référence', status: 'Original consultable en local', duration: null, slides: null, source: 'vuvio_pitchdeck_parisandco_v3_full.html', cover: '/_media/screenshots-root/pitch3-cover-check.png', originalCover: true, ready: true },
  { id: 'master', title: 'Master Deck', audience: 'Bibliothèque interne', status: 'Structure documentée · 33 slides + 2 annexes', duration: null, slides: 35, source: '07-MASTER-DECK-STRUCTURE.md', cover: '/pitch-assets/globe-branded.png', coverLabel: 'Visuel produit · structure de travail' },
  { id: 'inco', title: 'INCO · 5 minutes', audience: 'Jury INCO', status: 'Script source · brouillon fondateurs', duration: '5 min', slides: 9, source: 'PITCH-INCO-5MIN.md', cover: '/pitch-assets/earth-night-4k.jpg', coverLabel: 'Visuel de travail · Vuvio en direct', ready: true },
  { id: 'ft10', title: 'French Tech · 10 minutes', audience: 'Jury French Tech', status: 'Storyboard · version courte', duration: '10 min', slides: 12, source: 'PITCH-FRENCH-TECH-STORYBOARD.md', cover: '/pitch-assets/cycliste-phone.jpg', coverLabel: 'Visuel produit · storyboard' },
  { id: 'ft20', title: 'French Tech · 20 minutes', audience: 'Jury French Tech', status: 'Storyboard · version longue', duration: '20 min', slides: 18, source: 'PITCH-FRENCH-TECH-STORYBOARD.md', cover: '/pitch-assets/creator-cycling.jpg', coverLabel: 'Visuel produit · storyboard' },
  { id: 'investor', title: 'Investor Deck', audience: 'Investisseurs', status: 'À rapprocher des archives', duration: null, slides: null, source: 'Pitch archive à rapprocher', cover: '/pitch-assets/globevuvio.png', coverLabel: 'Visuel de travail' },
  { id: 'institutional', title: 'Institutional Funding Deck', audience: 'Financeurs', status: 'À produire', duration: null, slides: null, source: 'Matrice des versions', cover: '/pitch-assets/Guide.jpg', coverLabel: 'Visuel de travail' },
  { id: 'partner', title: 'Partner Deck', audience: 'Partenaires', status: 'À produire', duration: null, slides: null, source: 'Matrice des versions', cover: '/pitch-assets/Artisan.jpg', coverLabel: 'Visuel de travail' },
];
const originalDeckUrl = '/_archive/old-pitches/vuvio_pitchdeck_parisandco_v3_full.html';
const deckIds = ['master', 'inco', 'ft10', 'ft20'];
const deckSources = { ...factorySource, inco: incoSource.inco };
const storeKey = id => `vuvio-admin-v2-${id}-working-copy`;
const historyKey = id => `vuvio-admin-v2-${id}-rehearsals`;
const snapshotKey = id => `vuvio-admin-v2-${id}-snapshots`;
const sourceFile = id => id === 'master' ? '07-MASTER-DECK-STRUCTURE.md' : id === 'inco' ? 'PITCH-INCO-5MIN.md' : 'PITCH-FRENCH-TECH-STORYBOARD.md';
const pitchSource = { sourceCommit: '4b4c612' };
const seconds = value => { const [m, s] = String(value || '0:00').split(':').map(Number); return (m || 0) * 60 + (s || 0); };
const format = n => `${String(Math.floor(n / 60)).padStart(2, '0')}:${String(n % 60).padStart(2, '0')}`;
const formatSnapshotAt = value => new Date(value).toLocaleString('fr-FR', { dateStyle: 'medium', timeStyle: 'short' });

async function loadTractionSnapshot() {
  const sources = await loadTractionSources({ ids: ['visitorActivity', 'analyticsEvents', 'users', 'waitlist'], waitlistPeriod: 'all' });
  const allTime = deriveTraction(sources, { periodDays: null });
  const recent = deriveTraction(sources, { periodDays: 30 });
  const events = sources.analyticsEvents?.data;
  return {
    asOf: new Date().toISOString(),
    visitors: allTime.uniqueVisitors.value,
    accounts: allTime.accounts.value,
    activeUsers30d: recent.activeUsers.value,
    creators: null,
    waitlist: allTime.waitlist.value,
    waitlistError: sources.waitlist?.error?.message,
    eventsProduction: events ? events.filter(event => event.environment === 'production').length : null,
    eventsDevelopment: events ? events.filter(event => event.environment === 'development').length : null,
    eventsFetched: events?.length ?? null,
    eventsLimit: 10000,
    profilesFetched: sources.visitorActivity?.data?.length ?? null,
    profilesLimit: 2000,
    environment: 'production',
    sourceErrors: Object.values(sources).filter(source => source.status === 'error').map(source => `${source.id}: ${source.error.message}`),
    visitorSource: 'visitorActivity anonymized by anonymousId, attributed to production through analyticsEvents',
    accountNote: 'users document count; test account classification unavailable',
    activeUserNote: 'distinct userId with a tracked production event in trailing 30 days',
  };
}

function tractionCopy(snapshot) {
  return [
    `Traction snapshot — référence ${formatSnapshotAt(snapshot.asOf)}`,
    `Visiteurs uniques anonymes — Production · All Time : ${snapshot.visitors ?? 'indisponible'} (visitorActivity attribué via analyticsEvents; ${snapshot.profilesFetched ?? 'indisponible'}/${snapshot.profilesLimit} profils max et ${snapshot.eventsFetched ?? 'indisponible'}/${snapshot.eventsLimit} événements max lus)`,
    `Profils comptes — collection users, tous environnements : ${snapshot.accounts ?? 'indisponible'} — classification des comptes de test indisponible`,
    `Utilisateurs actifs — Production · 30 derniers jours : ${snapshot.activeUsers30d ?? 'indisponible'} — distinct userId avec événement suivi`,
    `Créateurs actifs : ${snapshot.creators ?? 'indisponible — source/critère à valider'}`,
    `Emails saisis sur la landing et actuellement présents dans launchWaitlist : ${snapshot.waitlist ?? `indisponible — ${snapshot.waitlistError || 'API Admin indisponible'}`}`,
    `Événements Analytics lus — Production : ${snapshot.eventsProduction ?? 'indisponible'} · Développement : ${snapshot.eventsDevelopment ?? 'indisponible'} — événements, pas des personnes`,
    ...(snapshot.sourceErrors.length ? [`Sources indisponibles : ${snapshot.sourceErrors.join(' ; ')}`] : []),
  ].join('\n');
}

function useWorkingSlides(id) {
  const [copies, setCopies] = useState(() => Object.fromEntries(deckIds.map(deckId => {
    try {
      const saved = JSON.parse(localStorage.getItem(storeKey(deckId)));
      return [deckId, (Array.isArray(saved) && saved.length ? saved : deckSources[deckId]).map((slide, index) => withPitchReferences({ ...slide, id: slide.id || `${deckId}-${slide.number || index + 1}` }, deckId))];
    } catch { return [deckId, deckSources[deckId].map(slide => withPitchReferences(slide, deckId))]; }
  })));
  const setSlides = update => setCopies(current => {
    const slides = typeof update === 'function' ? update(current[id]) : update;
    localStorage.setItem(storeKey(id), JSON.stringify(slides));
    return { ...current, [id]: slides };
  });
  return [copies[id], setSlides, copies];
}

const slideVisuals = ['/pitch-assets/earth-night-4k.jpg', '/pitch-assets/fisherman.jpg', '/pitch-assets/globe-branded.png', '/pitch-assets/watchvuvio.jpg', '/pitch-assets/Guide.jpg', '/pitch-assets/firefighter.jpg', '/pitch-assets/globe-pins.png', '/pitch-assets/ceciliaimagevuv.jpeg', '/pitch-assets/globevuvio.png'];

function Slide({ slide, index, total, deck }) {
  const excerpt = slide.content || slide.script?.split(/[.!?]/)[0];
  const image = slide.image || slideVisuals[index % slideVisuals.length];
  return <div className="av2-slide" style={{ backgroundImage: `linear-gradient(90deg,#061522e8,#06152270 82%),url("${image}")` }}><span>VUVIO / {deck.title.toUpperCase()} · BROUILLON À VALIDER</span><div><strong>{slide.title}</strong><p>{excerpt || 'Contenu à compléter avant présentation.'}</p>{slide.resolvedReferences?.map(ref => <p key={`${ref.kind}:${ref.id}`} className="av2-connected-slide">{ref.label} : {ref.value == null ? 'Source indisponible' : String(ref.value)} <small>· {ref.status}</small></p>)}</div><small>{String(index + 1).padStart(2, '0')} / {String(total).padStart(2, '0')}</small></div>;
}

function TractionReference() {
  const { user } = useAuth();
  const [state, setState] = useState(null);
  useEffect(() => { let active = true; loadTractionSnapshot().then(data => { if (active) setState({ data }); }).catch(error => { if (active) setState({ error: error.message }); }); return () => { active = false; }; }, [user?.uid]);
  const copy = () => { if (state?.data) navigator.clipboard?.writeText(tractionCopy(state.data)); };
  const data = state?.data;
  return <section className="av2-pitch-traction"><div><strong>Snapshot de traction · {data ? formatSnapshotAt(data.asOf) : 'chargement'}</strong><span>{data ? `${data.visitors ?? 'visiteurs indisponibles'} visiteurs anonymes · Production / All Time · ${data.accounts ?? 'comptes indisponibles'} profils comptes · tous environnements · ${data.activeUsers30d ?? 'actifs indisponibles'} actifs / 30 j · Production · ${data.waitlist ?? 'waitlist indisponible'} emails conservés dans launchWaitlist` : state?.error || 'Chargement des sources Analytics et Waitlist'}</span><small>Référence : {data?.eventsFetched ?? '—'} événements lus (limite {data?.eventsLimit ?? 10000}) et {data?.profilesFetched ?? '—'} profils (limite {data?.profilesLimit ?? 2000}). {data?.sourceErrors?.length ? `Sources indisponibles : ${data.sourceErrors.join(' ; ')}. ` : ''}Waitlist = emails saisis sur la landing encore présents dans Firestore. Comptes de test non classifiés ; créateurs actifs non calculables.</small></div><button onClick={copy} disabled={!data}>Copier le snapshot</button></section>;
}

function Library({ open }) {
  return <>
    <div className="av2-heading"><div><h1>Pitch Factory</h1><p>Présentations, scripts et contenus stratégiques partagés</p></div><span className="av2-state">Sources · {pitchSource.sourceCommit}</span></div>
    <div className="av2-pitch-note">Le Pitch Deck V3 original est consultable en local. Les visuels des autres versions sont des couvertures de travail basées sur les assets produit, pas des exports finalisés.</div>
    <TractionReference />
    <div className="av2-decks">{decks.map((deck, i) => <article className="av2-deck" key={deck.id}>
      <div className={`av2-deck-cover av2-cover-${i % 3} ${deck.originalCover ? 'original' : ''}`}>
        {deck.cover && <img src={deck.cover} alt={deck.originalCover ? 'Couverture réelle du Pitch Deck V3 original' : ''} />}
        {deck.originalCover ? <span className="av2-cover-original-label">Couverture originale · V3</span> : <><span>VUVIO · {deck.audience}</span><strong>{deck.title}</strong><small>{deck.duration || deck.audience}</small></>}
      </div>
      <div className="av2-deck-body"><div className="av2-deck-title"><h2>{deck.title}</h2><span>{deck.status}</span></div>
        <p>{deck.slides ? `${deck.slides} slides` : 'Nombre de slides à confirmer'} · {deck.duration || 'Durée à confirmer'}</p>
        <small>Source : {deck.source}</small><small>{deck.coverLabel || (deck.originalCover ? 'Couverture extraite de l’original' : 'Visuel de travail')}</small><small>Version et validation finale : à confirmer</small>
        <div className="av2-deck-actions">
          {deck.id === 'v3' ? <button onClick={() => open('original')}>Ouvrir le deck original</button> : deckIds.includes(deck.id) ? <><button onClick={() => open(deck.id, 'edit')}>Ouvrir / modifier</button><button onClick={() => open(deck.id, 'present')}>Présenter</button><button onClick={() => open(deck.id, 'rehearse')}>Répéter</button></> : <span>À produire · sources conservées</span>}
        </div>
      </div>
    </article>)}</div>
  </>;
}

function OriginalDeck({ close }) {
  return <div className="av2-original-deck"><div className="av2-heading"><div><button className="av2-text-button" onClick={close}><ArrowLeft size={16} /> Bibliothèque</button><h1>Pitch Deck V3 · original</h1><p>Document HTML d’archive affiché depuis le worktree local</p></div><a href={originalDeckUrl} target="_blank" rel="noreferrer">Ouvrir dans un onglet</a></div><iframe src={originalDeckUrl} title="Pitch Deck V3 original" /></div>;
}
const pitchDocUrl = file => `/docs/pitch-factory/${file}`;

function renderMarkdownBlock(block, index) {
  const lines = block.trim().split('\n');
  if (!block.trim()) return null;
  const heading = lines[0].match(/^(#{1,4})\s+(.*)$/);
  if (heading) { const Tag = `h${Math.min(heading[1].length + 1, 5)}`; return <Tag key={index}>{heading[2]}</Tag>; }
  if (lines.every(line => /^\s*[-*]\s+/.test(line))) return <ul key={index}>{lines.map((line, i) => <li key={i}>{line.replace(/^\s*[-*]\s+/, '')}</li>)}</ul>;
  if (lines.every(line => /^\s*\|/.test(line))) return <pre className="av2-source-table" key={index}>{block}</pre>;
  if (lines[0].startsWith('>')) return <blockquote key={index}>{lines.map(line => line.replace(/^>\s?/, '')).join(' ')}</blockquote>;
  return <p key={index}>{block}</p>;
}

function SourceDocument({ title, file, close, note }) {
  const [state, setState] = useState({ status: 'loading', text: '' });
  useEffect(() => { let live = true; fetch(pitchDocUrl(file)).then(response => { if (!response.ok) throw new Error(`HTTP ${response.status}`); return response.text(); }).then(text => { if (live) setState({ status: 'ready', text }); }).catch(error => { if (live) setState({ status: 'error', text: error.message }); }); return () => { live = false; }; }, [file]);
  return <section className="av2-source-document"><div className="av2-heading"><div><button className="av2-text-button" onClick={close}><ArrowLeft size={16} /> Bibliothèque</button><h1>{title}</h1><p>{file} · lecture de la source locale</p></div><span className="av2-state">{state.status === 'ready' ? 'Source originale · lecture seule' : state.status === 'loading' ? 'Chargement de la source' : 'Source locale indisponible'}</span></div>{note && <div className="av2-pitch-note">{note}</div>}{state.status === 'ready' ? <article className="av2-card av2-source-content">{state.text.split(/\n\s*\n/).map(renderMarkdownBlock)}</article> : <div className="av2-card av2-source-error">{state.status === 'loading' ? 'Lecture du document Pitch Factory…' : `Document non servi par cet environnement (${state.text}). Les fichiers source restent dans docs/pitch-factory.`}</div>}</section>;
}

function ConnectedReferences({ slide, deck, context, master, update, refresh }) {
  const [selected, setSelected] = useState('');
  const references = getPitchReferences(slide, deck.id);
  const resolved = resolvePitchSlide(slide, deck.id, context).resolvedReferences;
  const options = [
    ...['uniqueVisitors', 'sessions', 'accounts', 'activeUsers', 'waitlist', 'creators', 'lives', 'conversion'].map(key => ({ id: `traction.${key}`, label: `Traction · ${key}` })),
    ...strategicOptions().map(item => ({ ...item, label: `Stratégie · ${item.label}` })),
    ...Object.values(context.finance).filter(item => /^finance\.(revenue|netResult|closingCash|fundingNeed)\.20\d\d$/.test(item.id)).map(item => ({ id: item.id, label: `Finance · ${item.label} · ${item.year}` })),
    ...master.filter(item => deck.id !== 'master' && item.id !== slide.id).map(item => ({ id: item.id, label: `Master Deck · ${item.title}` })),
  ];
  const saveRefs = next => update('references', next);
  const add = () => { if (selected && !references.some(ref => ref.id === selected)) saveRefs([...references, { id: selected, kind: referenceKind(selected) }]); };
  return <section className="av2-connected-panel"><h3>Données connectées</h3><p>Valeurs lues à la source. Le texte et le script de cette slide restent propres à ce deck.</p>{context.financeError && <p>Finance : {context.financeError}</p>}<div className="av2-connected-add"><select aria-label="Source à connecter" value={selected} onChange={event => setSelected(event.target.value)}><option value="">Choisir une source ou un bloc Master</option>{options.map(item => <option key={item.id} value={item.id}>{item.label}</option>)}</select><button onClick={add} disabled={!selected}>Insérer</button><button onClick={refresh}>Actualiser les sources</button></div>{resolved.length ? resolved.map((ref, i) => <div className="av2-connected-row" key={`${ref.kind}:${ref.id}`}><strong>{ref.label}</strong><span>État : {ref.status} · validation : {ref.validationStatus}</span><p>Valeur actuelle : {ref.sourceValue == null ? 'indisponible' : String(ref.sourceValue)}</p><small>Source : {ref.provenance} · date : {ref.sourceDate || 'non indiquée'}{ref.scenario ? ` · scénario ${ref.scenario}` : ''}{ref.year ? ` · ${ref.year}` : ''}{ref.scope ? ` · ${ref.scope.environment || 'tous environnements'} · ${ref.scope.periodDays == null ? 'All Time' : `${ref.scope.periodDays} jours`}` : ''}</small><label>Exception propre à cette présentation<input value={references[i]?.override || ''} onChange={event => saveRefs(references.map((item, index) => index === i ? { ...item, override: event.target.value } : item))} placeholder="Valeur personnalisée (facultatif)" /></label><button onClick={() => saveRefs(references.filter((_, index) => index !== i))}>Retirer la référence</button></div>) : <p>Aucune référence connectée sur cette slide.</p>}</section>;
}

function Editor({ slides, setSlides, open, deck, context, master, refresh }) {
  const { user } = useAuth();
  const [index, setIndex] = useState(0); const [tab, setTab] = useState('Script oral'); const slide = slides[Math.min(index, slides.length - 1)] || slides[0];
  const [traction, setTraction] = useState(null);
  const [snapshots, setSnapshots] = useState(() => { try { return JSON.parse(localStorage.getItem(snapshotKey(deck.id))) || []; } catch { return []; } });
  useEffect(() => { let active = true; loadTractionSnapshot().then(data => { if (active) setTraction({ status: 'ready', data }); }).catch(error => { if (active) setTraction({ status: 'error', message: error.message }); }); return () => { active = false; }; }, [user?.uid]);
  const update = (field, value) => setSlides(s => s.map((item, i) => i === index ? { ...item, [field]: value } : item));
  const insertWaitlistTraction = () => { if (!traction?.data) return; const section = tractionCopy(traction.data); update('script', `${slide.script || ''}${slide.script ? '\n\n' : ''}${section}`); };
  const freeze = () => { const snapshot = createPitchSnapshot(deck.id, slides, context); const next = [snapshot, ...snapshots]; localStorage.setItem(snapshotKey(deck.id), JSON.stringify(next)); setSnapshots(next); };
  const move = delta => { const next = index + delta; if (next < 0 || next >= slides.length) return; const copy = [...slides]; [copy[index], copy[next]] = [copy[next], copy[index]]; setSlides(copy); setIndex(next); };
  const add = () => { setSlides(s => [...s, { id: `${deck.id}-local-${crypto.randomUUID()}`, number: s.length + 1, title: 'Nouvelle slide', content: '', duration: '0:30', script: '', source: 'Copie locale', image: '', notes: '', validationStatus: 'À compléter' }]); setIndex(slides.length); };
  const remove = () => { if (slides.length <= 1) return; setSlides(s => s.filter((_, i) => i !== index)); setIndex(Math.max(0, index - 1)); };
  return <><div className="av2-heading"><div><button className="av2-text-button" onClick={() => open('library')}><ArrowLeft size={16} /> Bibliothèque</button><h1>{deck.title} · Préparation</h1><p>Copie de travail locale · source : {deck.source} · brouillon fondateurs</p></div><div className="av2-pitch-top-actions"><button onClick={() => open(deck.id, 'present')}><Maximize2 size={15} /> Présenter</button><button onClick={() => open(deck.id, 'rehearse')}><Mic2 size={15} /> Répéter</button><button onClick={freeze}>Figer un snapshot daté</button></div></div>{snapshots.length > 0 && <div className="av2-pitch-note">Snapshots figés : {snapshots.map(item => <span key={item.id}><a href={`/admin-v2/pitch/${deck.id}/present?snapshot=${item.id}`}>{formatSnapshotAt(item.createdAt)} · présentation</a> · <a href={`/admin-v2/pitch/${deck.id}/rehearse?snapshot=${item.id}`}>répétition</a> </span>)}</div>}<div className="av2-pitch-traction"><div><strong>Snapshot de traction · préparation</strong><span>{traction?.status === 'ready' ? `${traction.data.visitors ?? "visiteurs indisponibles"} visiteurs prod · ${traction.data.accounts ?? "comptes indisponibles"} profils comptes · ${traction.data.activeUsers30d ?? "actifs indisponibles"} actifs/30j · ${traction.data.waitlist ?? 'waitlist indisponible'} emails landing · au ${new Date(traction.data.asOf).toLocaleDateString('fr-FR')}` : traction?.message || 'Chargement des sources Analytics'}</span><small>La waitlist compte uniquement les adresses email inscrites sur la landing. Le snapshot sépare comptes, actifs, visiteurs, créateurs et événements. Validation fondateur requise.</small></div><button onClick={insertWaitlistTraction} disabled={!traction?.data}>Ajouter le snapshot daté au script</button></div><div className="av2-editor"><div className="av2-thumbs"><div className="av2-card-head"><h2>Slides</h2><button onClick={add} aria-label="Ajouter une slide"><Plus size={16} /></button></div>{slides.map((s, i) => <button key={s.id || `${s.title}-${i}`} className={`av2-thumb ${i === index ? 'active' : ''}`} onClick={() => setIndex(i)}><img src={s.image || slideVisuals[i % slideVisuals.length]} alt="" /><span>{String(i + 1).padStart(2, '0')}</span><strong>{s.title}</strong></button>)}</div><div className="av2-editor-main"><Slide slide={resolvePitchSlide(slide, deck.id, context)} index={index} total={slides.length} deck={deck} /><ConnectedReferences slide={slide} deck={deck} context={context} master={master} update={update} refresh={refresh} /><div className="av2-editor-tabs">{['Script oral', 'Sources', 'Commentaires'].map(t => <button className={tab === t ? 'active' : ''} onClick={() => setTab(t)} key={t}>{t}</button>)}</div>{tab === 'Script oral' ? <textarea aria-label="Script oral" value={slide.script || ''} onChange={e => update('script', e.target.value)} /> : tab === 'Sources' ? <div className="av2-editor-info"><strong>Source :</strong> {slide.source || 'Source à préciser'} · commit {pitchSource.sourceCommit}<br /><strong>Statut :</strong> {slide.validationStatus || 'À valider'}{slide.hypothesis && <p>Hypothèse : {slide.hypothesis}</p>}{slide.notes && <p className="av2-preserve-lines">{slide.notes}</p>}<button onClick={() => open(deck.id, 'source')}>Lire le document source</button></div> : <div className="av2-editor-info">Commentaires et validation partagée : non connectés. Utiliser le questionnaire fondateurs avant diffusion.</div>}</div><div className="av2-properties"><h2>Propriétés</h2><label>Titre<input value={slide.title} onChange={e => update('title', e.target.value)} /></label><label>Durée cible<input value={slide.duration || ''} onChange={e => update('duration', e.target.value)} /></label><label>Texte affiché<textarea value={slide.content || ''} onChange={e => update('content', e.target.value)} /></label><label>Image de fond<input value={slide.image || ''} onChange={e => update('image', e.target.value)} placeholder="/pitch-assets/…" /></label><label>Notes<textarea value={slide.notes || ''} onChange={e => update('notes', e.target.value)} /></label><label>Statut<input value={slide.validationStatus || ''} onChange={e => update('validationStatus', e.target.value)} /></label><div className="av2-property-actions"><button onClick={() => move(-1)} disabled={index === 0}><ArrowUp size={14} /> Monter</button><button onClick={() => move(1)} disabled={index === slides.length - 1}><ArrowDown size={14} /> Descendre</button><button onClick={remove} disabled={slides.length <= 1}><Trash2 size={14} /> Supprimer</button></div><div className="av2-pitch-note">Les modifications sont enregistrées uniquement dans ce navigateur. Aucun document de référence n’est modifié.</div><p>Statut : <strong>{slide.validationStatus || 'À valider'}</strong></p><p>Exports PDF / PowerPoint : indisponibles.</p></div></div></>;
}

function Presenter({ slides, close, deck }) {
  const [index, setIndex] = useState(0);
  useEffect(() => { const onKey = e => { if (e.key === 'Escape') close(); if (e.key === 'ArrowRight') setIndex(i => Math.min(slides.length - 1, i + 1)); if (e.key === 'ArrowLeft') setIndex(i => Math.max(0, i - 1)); }; document.addEventListener('keydown', onKey); return () => document.removeEventListener('keydown', onKey); }, [close, slides.length]);
  const fullscreen = () => document.querySelector('.av2-presentation')?.requestFullscreen?.().catch(() => {});
  return <div className="av2-presentation"><button className="av2-present-close" onClick={close} aria-label="Fermer"><X size={22} /></button><button className="av2-present-full" onClick={fullscreen}><Maximize2 size={16} /> Plein écran</button><div className="av2-present-stage"><Slide slide={slides[index]} index={index} total={slides.length} deck={deck} /></div><div className="av2-present-controls"><button onClick={() => setIndex(i => Math.max(0, i - 1))} disabled={index === 0}><ArrowLeft size={18} /></button><span>{index + 1} / {slides.length}</span><button onClick={() => setIndex(i => Math.min(slides.length - 1, i + 1))} disabled={index === slides.length - 1}><ArrowRight size={18} /></button></div></div>;
}

function Rehearsal({ slides, close, deck }) {
  const [index, setIndex] = useState(0), [elapsed, setElapsed] = useState(0), [perSlide, setPerSlide] = useState({}), [running, setRunning] = useState(false), [finished, setFinished] = useState(false);
  const [history, setHistory] = useState(() => { try { return JSON.parse(localStorage.getItem(historyKey(deck.id))) || []; } catch { return []; } });
  useEffect(() => { if (!running) return; const timer = setInterval(() => { setElapsed(n => n + 1); setPerSlide(s => ({ ...s, [index]: (s[index] || 0) + 1 })); }, 1000); return () => clearInterval(timer); }, [running, index]);
  const finish = () => { setRunning(false); setFinished(true); const record = { date: new Date().toISOString(), seconds: elapsed, perSlide }; const next = [record, ...history].slice(0, 20); setHistory(next); localStorage.setItem(historyKey(deck.id), JSON.stringify(next)); };
  const target = seconds(slides[index].duration);
  const totalTarget = seconds(deck.duration) || slides.reduce((sum, slide) => sum + seconds(slide.duration), 0);
  return <><div className="av2-heading"><div><button className="av2-text-button" onClick={close}><ArrowLeft size={16} /> Bibliothèque</button><h1>Répétition · {deck.title}</h1><p>Temps cible : {totalTarget ? format(totalTarget) : 'à définir'} · session stockée localement</p></div><div className="av2-rehearsal-time"><Clock3 size={18} /> {format(elapsed)}</div></div><div className="av2-rehearsal"><div><Slide slide={slides[index]} index={index} total={slides.length} deck={deck} /><div className="av2-present-controls"><button onClick={() => setIndex(i => Math.max(0, i - 1))} disabled={index === 0}><ArrowLeft size={18} /></button><span>Slide {index + 1} / {slides.length}</span><button onClick={() => setIndex(i => Math.min(slides.length - 1, i + 1))} disabled={index === slides.length - 1}><ArrowRight size={18} /></button></div></div><aside className="av2-rehearsal-panel"><h2>Script oral / notes</h2><p>{slides[index].script || slides[index].notes || slides[index].content || 'Script à compléter.'}</p><div className="av2-rehearsal-stats"><span>Cette slide : {format(perSlide[index] || 0)}</span><span>Cible : {slides[index].duration || '—'}</span><strong className={target > 0 && (perSlide[index] || 0) > target ? 'over' : ''}>{target <= 0 ? 'Cible à définir' : (perSlide[index] || 0) > target ? 'Temps cible dépassé' : 'Dans le temps cible'}</strong></div><div className="av2-rehearsal-actions"><button onClick={() => setRunning(v => !v)}>{running ? 'Pause' : 'Démarrer'}</button><button onClick={finish} disabled={finished}>Terminer et enregistrer</button></div></aside></div>{finished && <div className="av2-card av2-rehearsal-summary"><h2>Résumé</h2><p>Durée réelle : {format(elapsed)} · cible : {totalTarget ? format(totalTarget) : 'à définir'}{totalTarget > 0 && ` · écart : ${elapsed >= totalTarget ? '+' : '−'}${format(Math.abs(elapsed - totalTarget))}`}</p><p>Les durées par slide sont conservées dans l’historique local.</p></div>}<div className="av2-card av2-rehearsal-summary"><h2>Historique local</h2>{history.length ? history.map((h, i) => <p key={i}>{new Date(h.date).toLocaleString('fr-FR')} · {format(h.seconds)}</p>) : <p>Aucune répétition terminée.</p>}</div></>;
}

export default function AdminV2Pitch() {
  const location = useLocation(), navigate = useNavigate(); const deckRoute = location.pathname.split('/')[3] || 'library'; const mode = location.pathname.split('/')[4] || 'library';
  const deckId = deckIds.includes(deckRoute) ? deckRoute : 'inco';
  const deck = decks.find(item => item.id === deckId);
  const [slides, setSlides, copies] = useWorkingSlides(deckId);
  const { user } = useAuth();
  const [context, setContext] = useState({ traction: {}, finance: {}, master: [] });
  const [revision, setRevision] = useState(0);
  useEffect(() => { let live = true; loadTractionSources({ ids: ['visitorActivity', 'websiteStats', 'analyticsEvents', 'users', 'waitlist'], waitlistPeriod: 'all' }).then(sources => { if (live) setContext(current => ({ ...current, traction: deriveTraction(sources, { periodDays: null }) })); }); return () => { live = false; }; }, [user?.uid, revision]);
  useEffect(() => { let live = true; loadFinancialData(user).then(finance => { if (live) setContext(current => ({ ...current, finance: finance.indicators, financeStatus: finance.status, financeError: finance.error, financeLastSync: finance.lastSync })); }); return () => { live = false; }; }, [user?.uid, revision]);
  const liveContext = { ...context, master: copies.master };
  const snapshotId = new URLSearchParams(location.search).get('snapshot');
  let savedSnapshot = null;
  try { savedSnapshot = snapshotId && (JSON.parse(localStorage.getItem(snapshotKey(deckId))) || []).find(item => item.id === snapshotId); } catch { /* An invalid local snapshot cannot replace the draft. */ }
  const displaySlides = savedSnapshot?.slides || slides.map(slide => resolvePitchSlide(slide, deckId, liveContext));
  const open = (next, nextMode) => navigate(next === 'library' ? '/admin-v2/pitch' : next === 'original' ? '/admin-v2/pitch/original' : `/admin-v2/pitch/${next}/${nextMode || 'edit'}`);
  const close = () => open('library');
  if (deckRoute === 'original') return <OriginalDeck close={close} />;
  if (deckIds.includes(deckRoute) && mode === 'source') return <SourceDocument title={`${deck.title} · document source`} file={sourceFile(deckId)} close={close} note="Document Pitch Factory original · lecture seule. Les modifications restent dans la copie locale." />;
  if (!deckIds.includes(deckRoute)) return <Library open={open} />;
  return mode === 'edit' ? <Editor key={deckId} slides={slides} setSlides={setSlides} open={open} deck={deck} context={liveContext} master={copies.master} refresh={() => setRevision(value => value + 1)} /> : mode === 'present' ? <Presenter key={`${deckId}-${snapshotId || "live"}`} slides={displaySlides} close={close} deck={deck} /> : mode === 'rehearse' ? <Rehearsal key={`${deckId}-${snapshotId || "live"}`} slides={displaySlides} close={close} deck={deck} /> : <Library open={open} />;
}
