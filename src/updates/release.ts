function versionParts(value: string) {
  const match = /^v?(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/.exec(value);
  return match?.slice(1).map(Number);
}

export async function checkForRelease() {
  const { getVersion } = await import('@tauri-apps/api/app');
  const current = versionParts(await getVersion());
  if (!current) throw new Error('Invalid app version');

  const response = await fetch('https://api.github.com/repos/Hyperrick/deskbreaker/releases/latest', {
    headers: { Accept: 'application/vnd.github+json' },
    signal: AbortSignal.timeout(6000),
  });
  if (!response.ok) throw new Error('Release check failed');
  const release = await response.json() as {
    tag_name?: unknown; draft?: boolean; prerelease?: boolean;
    assets?: Array<{ name?: string; state?: string }>;
  };
  if (typeof release.tag_name !== 'string') throw new Error('Invalid release');
  const latest = versionParts(release.tag_name);
  if (!latest || release.draft || release.prerelease) return null;
  const difference = latest.findIndex((part, index) => part !== current[index]);
  if (difference < 0 || latest[difference] < current[difference]) return null;

  const name = `Deskbreaker-${latest.join('.')}-macos-arm64.zip`;
  if (!Array.isArray(release.assets) || !release.assets.some((asset: { name?: string; state?: string }) =>
    asset?.name === name && asset.state === 'uploaded')) return null;
  return { version: latest.join('.') };
}

export async function openLatestRelease() {
  const { invoke } = await import('@tauri-apps/api/core');
  await invoke('open_latest_release');
}
