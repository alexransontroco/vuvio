/**
 * AdminV2SecureDocs — Visionneuse de documents internes sécurisée
 *
 * Les documents ne sont PAS dans le bundle public (exclus de import.meta.glob).
 * Ils sont servis par la Cloud Function GET /api/admin/docs/:id avec contrôle
 * des permissions par catégorie (owner-only → security → business → qa → technical).
 *
 * Permissions : tous les workspace users authentifiés ont accès aux catégories
 * technical et qa. Les catégories sensibles (security, owner-only) sont filtrées
 * côté serveur si l'utilisateur n'a pas le rôle requis.
 */

import { useState, useEffect, useCallback, useMemo } from 'react';
import { ChevronLeft, FileText, Lock, RefreshCw, Search, Shield, AlertCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';

const API_BASE = import.meta.env.VITE_API_PROXY_TARGET
  ? `${import.meta.env.VITE_API_PROXY_TARGET}/api`
  : '/api';

const CATEGORY_META = {
  'owner-only': { label: 'Propriétaires', color: '#ff7a6a', icon: Lock },
  security:     { label: 'Sécurité',       color: '#f0a832', icon: Shield },
  business:     { label: 'Business',       color: '#89f0a8', icon: FileText },
  qa:           { label: 'QA',             color: '#8b7cf8', icon: FileText },
  technical:    { label: 'Technique',      color: '#21c9d4', icon: FileText },
};

const DOMAIN_LABELS = {
  'ops': 'Ops & Sécurité', 'business': 'Business', 'strategy': 'Stratégie',
  'pitch-factory': 'Pitch Factory', 'growth': 'Croissance', 'backend': 'Backend',
  'streaming': 'Streaming', 'mobile': 'Mobile', 'archive': 'Archive',
  'root': 'Général', 'analytics': 'Analytics', 'gear': 'Équipement',
  'globe': 'Globe', 'i18n': 'i18n', 'products': 'Produits',
  'vuvio-product-reference': 'Référence Produit',
};

// ── Minimal markdown renderer (plain text, no XSS risk) ─────────────────────

function renderMarkdownLine(line) {
  return line
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/\*([^*]+)\*/g, '<em>$1</em>')
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>');
}

function renderMarkdown(md) {
  const lines = md.split('\n');
  let html = '';
  let inCode = false;
  let codeLines = [];
  let inList = false;

  for (const raw of lines) {
    const line = raw.trimEnd();

    if (line.startsWith('```')) {
      if (inCode) {
        const escaped = codeLines.join('\n').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
        html += `<pre><code>${escaped}</code></pre>`;
        codeLines = [];
        inCode = false;
      } else {
        if (inList) { html += '</ul>'; inList = false; }
        inCode = true;
      }
      continue;
    }
    if (inCode) { codeLines.push(line); continue; }

    if (!line) { if (inList) { html += '</ul>'; inList = false; } html += '<br>'; continue; }
    if (/^#{1,6}\s/.test(line)) {
      if (inList) { html += '</ul>'; inList = false; }
      const level = line.match(/^(#+)/)[1].length;
      const text = renderMarkdownLine(line.replace(/^#+\s+/, ''));
      html += `<h${level}>${text}</h${level}>`;
    } else if (/^[-*]\s/.test(line)) {
      if (!inList) { html += '<ul>'; inList = true; }
      html += `<li>${renderMarkdownLine(line.replace(/^[-*]\s+/, ''))}</li>`;
    } else if (/^\d+\.\s/.test(line)) {
      if (!inList) { html += '<ol>'; inList = true; }
      html += `<li>${renderMarkdownLine(line.replace(/^\d+\.\s+/, ''))}</li>`;
    } else if (line.startsWith('> ')) {
      if (inList) { html += '</ul>'; inList = false; }
      html += `<blockquote>${renderMarkdownLine(line.slice(2))}</blockquote>`;
    } else if (/^---+$/.test(line)) {
      if (inList) { html += '</ul>'; inList = false; }
      html += '<hr>';
    } else {
      if (inList) { html += '</ul>'; inList = false; }
      html += `<p>${renderMarkdownLine(line)}</p>`;
    }
  }
  if (inList) html += '</ul>';
  if (inCode && codeLines.length) {
    const escaped = codeLines.join('\n').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    html += `<pre><code>${escaped}</code></pre>`;
  }
  return html;
}

// ── API helpers ──────────────────────────────────────────────────────────────

async function apiFetch(user, path) {
  const token = await user.getIdToken();
  const res = await fetch(`${API_BASE}${path}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.error || body.message || `HTTP ${res.status}`);
  }
  return res.json();
}

// ── Components ───────────────────────────────────────────────────────────────

function CategoryBadge({ category }) {
  const meta = CATEGORY_META[category] || { label: category, color: '#6b8fa0' };
  return (
    <span style={{ fontSize: 10, padding: '1px 6px', borderRadius: 3, border: `1px solid ${meta.color}44`, color: meta.color, background: '#0d2436', marginLeft: 4 }}>
      {meta.label}
    </span>
  );
}

function DocList({ docs, selectedId, onSelect, search }) {
  const q = search.toLowerCase();
  const grouped = useMemo(() => {
    const filtered = docs.filter(d =>
      !q || d.title.toLowerCase().includes(q) || d.domain.toLowerCase().includes(q) || d.category.toLowerCase().includes(q)
    );
    const groups = {};
    for (const doc of filtered) {
      const domain = doc.domain || 'root';
      if (!groups[domain]) groups[domain] = [];
      groups[domain].push(doc);
    }
    return groups;
  }, [docs, q]);

  if (!Object.keys(grouped).length) {
    return <div style={{ padding: '24px 16px', color: '#6b8fa0', fontSize: 13 }}>Aucun document trouvé.</div>;
  }

  return (
    <div className="adocs-list">
      {Object.entries(grouped).map(([domain, domainDocs]) => (
        <div key={domain} className="adocs-group">
          <div className="adocs-group-label">{DOMAIN_LABELS[domain] || domain}</div>
          {domainDocs.map(doc => (
            <button
              key={doc.id}
              className={`adocs-item ${doc.id === selectedId ? 'active' : ''}`}
              onClick={() => onSelect(doc)}
            >
              <FileText size={13} strokeWidth={1.7} />
              <span className="adocs-item-title">{doc.title}</span>
              <CategoryBadge category={doc.category} />
            </button>
          ))}
        </div>
      ))}
    </div>
  );
}

function DocViewer({ doc, content, loading, error }) {
  if (loading) {
    return (
      <div className="adocs-loading">
        <span className="adocs-spinner" />
        Chargement…
      </div>
    );
  }
  if (error) {
    return (
      <div className="adocs-error">
        <AlertCircle size={18} />
        <span>{error}</span>
      </div>
    );
  }
  if (!doc) {
    return (
      <div className="adocs-empty-state">
        <FileText size={40} strokeWidth={1.2} />
        <p>Sélectionnez un document</p>
      </div>
    );
  }

  const meta = CATEGORY_META[doc.category];
  return (
    <div className="adocs-viewer">
      <div className="adocs-viewer-head">
        <h2>{doc.title}</h2>
        <div className="adocs-viewer-meta">
          <CategoryBadge category={doc.category} />
          <span style={{ fontSize: 11, color: '#6b8fa0', marginLeft: 8 }}>{doc.path}</span>
          <span style={{ fontSize: 11, color: '#6b8fa0', marginLeft: 8 }}>{(doc.size / 1024).toFixed(1)} Ko</span>
        </div>
        {meta?.icon === Lock && (
          <div className="adocs-sensitive-banner">
            <Lock size={13} /> Document sensible — accès propriétaires uniquement
          </div>
        )}
      </div>
      <div
        className="adocs-content"
        dangerouslySetInnerHTML={{ __html: content ? renderMarkdown(content) : '' }}
      />
    </div>
  );
}

// ── Main component ───────────────────────────────────────────────────────────

export default function AdminV2SecureDocs({ filterCategory }) {
  const { user } = useAuth();
  const [docs, setDocs] = useState([]);
  const [selectedDoc, setSelectedDoc] = useState(null);
  const [content, setContent] = useState(null);
  const [listLoading, setListLoading] = useState(true);
  const [contentLoading, setContentLoading] = useState(false);
  const [listError, setListError] = useState(null);
  const [contentError, setContentError] = useState(null);
  const [search, setSearch] = useState('');
  const [showList, setShowList] = useState(true);

  const loadDocs = useCallback(async () => {
    if (!user) return;
    try {
      setListLoading(true);
      setListError(null);
      const data = await apiFetch(user, '/admin/docs');
      let list = data.docs || [];
      if (filterCategory) list = list.filter(d => d.category === filterCategory);
      setDocs(list);
    } catch (err) {
      setListError(err.message);
    } finally {
      setListLoading(false);
    }
  }, [user, filterCategory]);

  useEffect(() => { loadDocs(); }, [loadDocs]);

  const selectDoc = useCallback(async (doc) => {
    setSelectedDoc(doc);
    setContent(null);
    setContentError(null);
    setContentLoading(true);
    if (window.innerWidth < 768) setShowList(false);
    try {
      const data = await apiFetch(user, `/admin/docs/${encodeURIComponent(doc.id)}`);
      setContent(data.content || '');
    } catch (err) {
      setContentError(err.message);
    } finally {
      setContentLoading(false);
    }
  }, [user]);

  if (listLoading) {
    return (
      <div className="adocs-loading">
        <span className="adocs-spinner" />
        Chargement des documents sécurisés…
      </div>
    );
  }

  if (listError) {
    return (
      <div className="adocs-root">
        <div className="adocs-error" style={{ margin: 24 }}>
          <AlertCircle size={18} />
          <span>{listError}</span>
          <button onClick={loadDocs} style={{ marginLeft: 8 }}>Réessayer</button>
        </div>
      </div>
    );
  }

  return (
    <div className="adocs-root">
      <div className="adocs-toolbar">
        {!showList && (
          <button className="adocs-back-btn" onClick={() => setShowList(true)} aria-label="Retour à la liste">
            <ChevronLeft size={16} /> Liste
          </button>
        )}
        <div className="adocs-search">
          <Search size={13} />
          <input
            type="search"
            placeholder="Rechercher…"
            value={search}
            onChange={e => setSearch(e.target.value)}
            aria-label="Rechercher un document"
          />
        </div>
        <span className="adocs-count">{docs.length} doc{docs.length > 1 ? 's' : ''}</span>
        <button className="adocs-refresh" onClick={loadDocs} title="Actualiser" aria-label="Actualiser">
          <RefreshCw size={14} />
        </button>
      </div>
      <div className="adocs-layout">
        {(showList || window.innerWidth >= 768) && (
          <DocList docs={docs} selectedId={selectedDoc?.id} onSelect={selectDoc} search={search} />
        )}
        {(!showList || window.innerWidth >= 768) && (
          <DocViewer doc={selectedDoc} content={content} loading={contentLoading} error={contentError} />
        )}
      </div>
    </div>
  );
}
