export default function AdminV2WorkspaceConflict({ shared, kind, legacyId, data }) {
  const id = `${kind}:${encodeURIComponent(legacyId)}`;
  const remote = shared.conflicts[id];
  if (!remote) return null;
  return <details className="av2-card av2-section" open><summary>Conflit de version · {legacyId}</summary><p>Version distante {remote.version} · modifiée le {remote.updatedAt || 'date inconnue'} par {remote.updatedBy || 'auteur inconnu'}. Votre brouillon local est conservé.</p><div className="av2-workspace-compare"><div><h4>Brouillon local</h4><pre>{JSON.stringify(data, null, 2)}</pre></div><div><h4>Version distante</h4><pre>{JSON.stringify(remote.data, null, 2)}</pre></div></div><button type="button" onClick={() => shared.resolve(legacyId, data)}>Remplacer explicitement la version distante</button> <button type="button" onClick={() => shared.keepRemote(legacyId)}>Conserver la version distante et mon brouillon local</button></details>;
}
