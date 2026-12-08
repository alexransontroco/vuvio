export const CHANTIERS = [
  { id: 'admin-v2', name: 'Admin V2', status: 'deployed', branch: 'main', worktree: '~/Desktop/vuvio-admin-v2', lastCommit: 'f5803526', lastActivity: '2026-12-08', agent: 'Claude Code', objective: 'Centre de pilotage unifié Vuvio', nextAction: 'Attribuer claims Cécilia et Douglas via /admin-v2/team', deployStatus: 'Production — vuvio.app' },
  { id: 'mvp-stabilization', name: 'MVP Stabilization', status: 'in-progress', branch: 'fix/mvp-stabilization-20261205', worktree: '~/Desktop/vuvio-mvp-stabilization', lastCommit: '2c3f5b5', lastActivity: '2026-12-05', agent: 'Claude Code', objective: 'Corriger les P0 identifiés avant lancement', nextAction: 'Tests manuels navigateur des fixes P0', deployStatus: 'Non déployé — build local OK' },
  { id: 'creator-pilots', name: 'Creator Pilots', status: 'in-progress', branch: 'feat/creator-pilots', worktree: '~/Desktop/vuvio-creator-pilots', lastCommit: null, lastActivity: '2026-12-01', agent: 'Claude Code', objective: 'Programme pilote créateurs avec tracking acquisition', nextAction: 'Configurer RESEND_API_KEY dans functions/.env.local', deployStatus: 'Non déployé' },
  { id: 'onboarding-v2', name: 'Onboarding V2', status: 'deployed', branch: 'main', worktree: '~/Desktop/vuvio-admin-v2', lastCommit: null, lastActivity: '2026-12-06', agent: 'Claude Code', objective: 'Onboarding RPG V2 — équipement, activités, biographie', nextAction: null, deployStatus: 'Production — vuvio.app' },
  { id: 'globe-test8', name: 'Globe Test 8', status: 'experimental', branch: 'dev', worktree: '~/Desktop/Vuvio-Lab', lastCommit: null, lastActivity: '2026-11-23', agent: 'Claude Code', objective: 'Prototype MapLibre vector perf optimisé', nextAction: 'Validation comparaison Test8-Pre vs Production', deployStatus: 'Local — /globe-test-8' },
  { id: 'streaming-webrtc', name: 'Streaming & WebRTC', status: 'deployed', branch: 'main', worktree: '~/Desktop/vuvio-admin-v2', lastCommit: null, lastActivity: '2026-11-25', agent: 'Claude Code', objective: 'WHIP→WHEP/HLS multi-viewer + recording', nextAction: 'TURN prod à configurer', deployStatus: 'Production' },
  { id: 'workshop', name: 'Workshop / Together', status: 'prototyped', branch: 'dev', worktree: '~/Desktop/vuvio-admin-v2', lastCommit: null, lastActivity: '2026-11-19', agent: 'Claude Code', objective: 'SFU CF Realtime — activité partagée en direct', nextAction: 'Test avec CF credentials réels', deployStatus: 'Local uniquement — feature flag' },
  { id: 'landing', name: 'Landing Page', status: 'deployed', branch: 'main', worktree: '~/Desktop/vuvio-admin-v2', lastCommit: null, lastActivity: '2026-11-18', agent: 'Claude Code', objective: 'Landing immersive avec waitlist Turnstile', nextAction: null, deployStatus: 'Production — vuvio.app' },
  { id: 'pause-resume', name: 'Pause / Resume Live', status: 'prototyped', branch: 'dev', worktree: '~/Desktop/vuvio-admin-v2', lastCommit: null, lastActivity: '2026-11-23', agent: 'Claude Code', objective: 'Pause track-mute WHIP + feature flag', nextAction: 'Étape C — PoC Cloudflare', deployStatus: 'Local — feature flag VITE_PAUSE_RESUME_ENABLED' },
];

export const AGENTS = [
  { id: 'claude-code', name: 'Claude Code', type: 'general', capabilities: ['Code', 'Architecture', 'Déploiement', 'Tests', 'Sécurité'], status: 'active', chantiers: ['admin-v2', 'mvp-stabilization', 'onboarding-v2', 'streaming-webrtc'], config: 'CLI + Desktop app + VS Code extension' },
  { id: 'vuvio-qa', name: 'vuvio-qa', type: 'specialized', capabilities: ['Audit qualité', 'Bug reports', 'Rapports priorisés'], status: 'available', chantiers: [], config: 'Agent disponible dans Claude Code' },
  { id: 'vuvio-product', name: 'vuvio-product', type: 'specialized', capabilities: ['Scope MVP', 'Vision produit', 'Évaluation features'], status: 'available', chantiers: [], config: 'Agent disponible dans Claude Code' },
  { id: 'vuvio-launch', name: 'vuvio-launch', type: 'specialized', capabilities: ['Outreach créateurs', 'Stratégie contenu', 'Launch sequencing'], status: 'available', chantiers: [], config: 'Agent disponible dans Claude Code' },
  { id: 'codex', name: 'OpenAI Codex', type: 'general', capabilities: ['Code', 'Tests', 'Refactoring'], status: 'available', chantiers: [], config: 'Branches codex/* dans le dépôt' },
];

export const SKILLS_MCP = [
  { id: 'claude-mem', name: 'claude-mem:mcp-search', type: 'mcp', function: 'Mémoire persistante et recherche cross-session', status: 'active', location: 'MCP server', lastVerified: '2026-12-08' },
  { id: 'claude-docs', name: 'Claude Docs (claude.ai)', type: 'mcp', function: 'Documents collaboratifs persistants', status: 'available', location: 'claude.ai', lastVerified: '2026-12-08' },
  { id: 'skill-vuvio-qa', name: 'vuvio-qa', type: 'skill', function: 'QA agent spécialisé Vuvio', status: 'active', location: 'Claude Code agents', lastVerified: '2026-12-08' },
  { id: 'skill-vuvio-product', name: 'vuvio-product', type: 'skill', function: 'Product manager agent Vuvio', status: 'active', location: 'Claude Code agents', lastVerified: '2026-12-08' },
  { id: 'skill-vuvio-launch', name: 'vuvio-launch', type: 'skill', function: 'Launch & growth agent Vuvio', status: 'active', location: 'Claude Code agents', lastVerified: '2026-12-08' },
  { id: 'memory-files', name: 'Fichiers mémoire auto', type: 'config', function: 'Persistance mémoire entre sessions', status: 'active', location: '~/.claude/projects/*/memory/', lastVerified: '2026-12-08' },
];

export const DEPLOYMENTS = [
  { id: 'deploy-f7-hosting', date: '2026-12-08', env: 'Production', branch: 'main', commit: 'f5803526', services: ['Hosting'], result: 'success', notes: 'Fix badge admin profil → /admin-v2' },
  { id: 'deploy-f6-api', date: '2026-12-08', env: 'Production', branch: 'main', commit: '632d230b', services: ['Functions:api', 'Hosting', 'Firestore Rules'], result: 'success', notes: 'Admin V2 Phase C — claims handler, security hardening' },
  { id: 'deploy-onboarding', date: '2026-12-06', env: 'Production', branch: 'main', commit: null, services: ['Hosting'], result: 'success', notes: 'Onboarding V2 RPG responsive' },
];
