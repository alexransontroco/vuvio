#!/usr/bin/env node
/**
 * Generates functions/docs-index.json and copies markdown files to
 * functions/docs-content/ so the Cloud Function can serve them securely.
 *
 * Run before deploying functions:
 *   node scripts/build-docs-index.mjs
 */

import { readFileSync, writeFileSync, mkdirSync, copyFileSync, existsSync } from 'fs';
import { join, relative, basename, extname, dirname } from 'path';
import { readdirSync, statSync } from 'fs';

const ROOT = new URL('..', import.meta.url).pathname;
const DOCS_SRC = join(ROOT, 'docs');
const OUT_DIR = join(ROOT, 'functions');
const CONTENT_OUT = join(OUT_DIR, 'docs-content');
const INDEX_OUT = join(OUT_DIR, 'docs-index.json');

// ── Category rules (order matters — first match wins) ─────────────────────────
const CATEGORY_RULES = [
  // Owner-only: sensitive internal audits with security findings
  { match: (p) => p.startsWith('ops/admin-audit/'), category: 'owner-only' },
  { match: (p) => p.startsWith('ops/') || p === 'ops', category: 'security' },
  // Business / strategy content
  { match: (p) => p.startsWith('business/') || p.startsWith('strategy/') || p.startsWith('pitch-factory/') || p.startsWith('growth/'), category: 'business' },
  // QA documents
  { match: (p) => /\/(QA|qa|TEST|test|READINESS|AUDIT|CHECKLIST)/i.test(p) || /^(QA|MVP_READINESS|.*CHECKLIST)/i.test(basename(p)), category: 'qa' },
  // Everything else is technical
  { match: () => true, category: 'technical' },
];

function categoryFor(relPath) {
  const rule = CATEGORY_RULES.find((r) => r.match(relPath));
  return rule?.category ?? 'technical';
}

function titleFrom(filePath, content) {
  const h1 = content.match(/^#\s+(.+)/m);
  if (h1) return h1[1].trim();
  return basename(filePath, extname(filePath)).replace(/[-_]/g, ' ');
}

function domainFrom(relPath) {
  const parts = relPath.split('/');
  if (parts.length === 1) return 'root';
  return parts[0];
}

function idFrom(relPath) {
  return relPath.replace(/[^a-zA-Z0-9-_/]/g, '_').replace(/\//g, '--');
}

function collectMarkdown(dir, base = '') {
  const entries = [];
  for (const name of readdirSync(dir)) {
    const abs = join(dir, name);
    const rel = base ? `${base}/${name}` : name;
    const stat = statSync(abs);
    if (stat.isDirectory()) {
      entries.push(...collectMarkdown(abs, rel));
    } else if (extname(name).toLowerCase() === '.md') {
      entries.push({ abs, rel });
    }
  }
  return entries;
}

// ── Build ─────────────────────────────────────────────────────────────────────
const files = collectMarkdown(DOCS_SRC);
const docs = [];

for (const { abs, rel } of files) {
  const content = readFileSync(abs, 'utf8');
  const category = categoryFor(rel);
  const id = idFrom(rel);
  const dest = join(CONTENT_OUT, rel);
  mkdirSync(dirname(dest), { recursive: true });
  copyFileSync(abs, dest);
  docs.push({
    id,
    path: rel,
    title: titleFrom(rel, content),
    category,
    domain: domainFrom(rel),
    size: Buffer.byteLength(content, 'utf8'),
  });
}

const index = {
  generatedAt: new Date().toISOString(),
  docs,
};

writeFileSync(INDEX_OUT, JSON.stringify(index, null, 2), 'utf8');
console.log(`✓ docs-index.json — ${docs.length} docs`);

const byCat = docs.reduce((acc, d) => { acc[d.category] = (acc[d.category] || 0) + 1; return acc; }, {});
for (const [cat, n] of Object.entries(byCat)) {
  console.log(`  ${cat}: ${n}`);
}
