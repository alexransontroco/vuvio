import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';

const shots = import.meta.glob('../../docs/vuvio-product-reference/screens/*.png', { query: '?url', import: 'default', eager: true });
const documents = import.meta.glob(['../../docs/**/*.md', '!../../docs/ops/**', '!../../docs/business/**', '!../../docs/strategy/**', '!../../docs/growth/**', '!../../docs/pitch-factory/**', '!../../docs/vuvio-product-reference/**'], { query: '?raw', import: 'default' });
const features = [
  ['Watch', 'Visionnage du flux live', '/watch', 'watch.png', 'docs/vuvio-complete-overview.md'],
  ['Explore', 'Découverte des contenus et créateurs', '/explore', 'explore.png', 'docs/vuvio-complete-overview.md'],
  ['Globe', 'Découverte géographique des lives', '/globe', 'Globe.png', 'docs/globe/README.md'],
  ['Upcoming Lives', 'Programmation et découverte des directs à venir', '/watch', '', 'docs/vuvio-complete-overview.md'],
  ['Live Streaming', 'Publication et diffusion des directs POV', '/watch', '', 'docs/streaming/LIVE_SUMMARY_IMPLEMENTATION.md'],
  ['Onboarding', 'Création et complétion de profil', '/login', '', 'docs/vuvio-reference-produit-non-technique.md'],
  ['Profils', 'Identité et présence des membres', '/profile', 'profil.png', 'docs/vuvio-complete-overview.md'],
  ['Équipement', 'Produits utilisés et recommandés', '/explore', 'equipement.png', 'docs/gear/README.md'],
  ['Replay', 'Lecture des directs enregistrés', '/watch', 'replay-recap.png', 'docs/streaming/LIVE_SUMMARY_IMPLEMENTATION.md'],
  ['Highlights', 'Extraits des lives', '/watch', '', 'docs/streaming/ai-post-live-analysis.md'],
  ['Workshop', 'Collaboration en direct', '/watch', '', 'docs/workshop-together-phase3/IMPLEMENTATION_ROADMAP.md'],
  ['Open to Join', 'Participation ouverte pendant un live', '/watch', '', 'docs/workshop-together-phase3/WORKSHOP_TOGETHER_ARCHITECTURE.md'],
  ['Together', 'Expérience de live à plusieurs', '/watch', '', 'docs/workshop-together-phase3/WORKSHOP_TOGETHER_ARCHITECTURE.md'],
  ['Creator Pilots', 'Parcours pilote des créateurs', '/watch', '', 'docs/vuvio-complete-overview.md'],
  ['Notifications', 'Alertes de suivi et d’activité', '/watch', '', 'docs/vuvio-complete-overview.md'],
  ['Modération', 'Confiance et sécurité des membres', '/admin-v2/moderation', '', 'docs/moderation.md'],
  ['Partage', 'Diffusion de liens vers lives et profils', '/watch', '', 'docs/vuvio-complete-overview.md'],
  ['PWA', 'Installation et usage web mobile', '/watch', '', 'docs/vuvio-complete-overview.md'],
  ['Authentification', 'Connexion email et Google', '/login', '', 'docs/vuvio-complete-overview.md'],
  ['Catalogue produits', 'Fiches produit et affiliation', '/explore', '', 'docs/products/README.md'],
];
const screenshot = file => Object.entries(shots).find(([path]) => path.endsWith('/' + file))?.[1];
const sourceMeta = raw => ({
  status: raw.match(/^Status:\s*(.+)$/im)?.[1]?.trim() || null,
  reviewed: raw.match(/^Last reviewed:\s*(.+)$/im)?.[1]?.trim() || null,
});

export default function AdminV2Product() {
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState('Watch');
  const [filter, setFilter] = useState('all');
  const [documentState, setDocumentState] = useState({ path: '', status: 'loading', meta: null });
  const visible = useMemo(() => features.filter(feature => (filter === 'all' || (filter === 'screenshot' ? !!feature[3] : feature[4].includes(filter))) && feature.join(' ').toLowerCase().includes(query.toLowerCase())), [query, filter]);
  const current = features.find(feature => feature[0] === selected) || features[0];
  useEffect(() => {
    let active = true;
    const path = current[4];
    const loader = documents[`../../${path}`];
    setDocumentState({ path, status: 'loading', meta: null });
    if (!loader) {
      setDocumentState({ path, status: 'missing', meta: null });
      return () => { active = false; };
    }
    loader().then(raw => { if (active) setDocumentState({ path, status: 'ready', meta: sourceMeta(raw) }); }).catch(() => { if (active) setDocumentState({ path, status: 'error', meta: null }); });
    return () => { active = false; };
  }, [current[4]]);
  const dedicatedSource = !['docs/vuvio-complete-overview.md', 'docs/vuvio-reference-produit-non-technique.md'].includes(current[4]);
  const sourceStatus = documentState.path === current[4] && documentState.status === 'ready' ? documentState.meta?.status : null;
  return <div className="av2-product">
    <div className="av2-heading"><div><h1>Product Center</h1><p>{features.length} fonctionnalités recensées · statut de déploiement à confirmer par environnement</p></div><Link to="/admin-v2/documents?doc=docs/vuvio-complete-overview.md">Référence produit</Link></div>
    <div className="av2-connections-filters"><input aria-label="Rechercher une fonctionnalité" placeholder="Rechercher une fonctionnalité" value={query} onChange={event => setQuery(event.target.value)} /><select aria-label="Filtrer les fonctionnalités" value={filter} onChange={event => setFilter(event.target.value)}><option value="all">Toutes</option><option value="screenshot">Avec capture</option><option value="workshop">Workshop / Together</option><option value="streaming">Streaming</option><option value="products">Produits</option></select></div>
    <div className="av2-product-layout"><div className="av2-product-grid">{visible.map(feature => <button type="button" className={'av2-card av2-product-card' + (selected === feature[0] ? ' active' : '')} key={feature[0]} onClick={() => setSelected(feature[0])}><strong>{feature[0]}</strong><span>{feature[1]}</span><small>{feature[3] ? 'Capture existante' : 'Sans capture dédiée'} · Statut non vérifié</small></button>)}{!visible.length && <p>Aucune fonctionnalité ne correspond aux filtres.</p>}</div>
      <section className="av2-card av2-product-detail"><div className="av2-heading"><div><h2>{current[0]}</h2><p>{current[1]}</p></div></div>{current[3] && screenshot(current[3]) && <img src={screenshot(current[3])} alt={'Capture de référence ' + current[0]} loading="lazy" />}
        <dl><dt>Source documentaire</dt><dd>{dedicatedSource ? 'Document dédié' : 'Référence transversale'} · {current[4]}</dd><dt>État du document</dt><dd>{documentState.path !== current[4] || documentState.status === 'loading' ? 'Lecture…' : sourceStatus || (documentState.status === 'ready' ? 'Non renseigné dans le document' : 'Source indisponible')}{documentState.meta?.reviewed ? ` · revue ${documentState.meta.reviewed}` : ''}</dd><dt>Statut de la fonctionnalité</dt><dd>Non consolidé ; l'état du document ne prouve pas le déploiement</dd><dt>Production / développement</dt><dd>Non vérifié dans cette recette</dd><dt>Expérimentation et branche Git</dt><dd>Non confirmées</dd><dt>Évolutions, tests et bugs</dt><dd>À consulter dans la source et les audits ; aucune synthèse confirmée</dd><dt>Blocages et prochaine action</dt><dd>Qualifier le statut avec une preuve de recette et la branche déployée</dd></dl>
        <div className="av2-product-links"><Link to={'/admin-v2/documents?doc=' + encodeURIComponent(current[4])}>Document associé</Link><Link to="/admin-v2/roadmap">Roadmap</Link><Link to="/admin-v2/experiments">Expérimentations</Link><Link to="/admin-v2/audits">Tests et audits</Link></div>
      </section></div>
  </div>;
}
