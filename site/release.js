const latestRelease = 'https://api.github.com/repos/Hyperrick/deskbreaker/releases/latest';
const download = document.querySelector('.download');
const versionLabel = document.querySelector('#download-version');
const versionPattern = /^v(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/;

async function syncDownload() {
  try {
    const response = await fetch(latestRelease, { signal: AbortSignal.timeout(6000) });
    if (!response.ok) return;
    const release = await response.json();
    if (typeof release.tag_name !== 'string' || release.draft || release.prerelease) return;
    const version = versionPattern.exec(release.tag_name);
    const fallback = versionPattern.exec(versionLabel.textContent);
    if (!version || !fallback) return;

    const parts = version.slice(1).map(Number);
    const current = fallback.slice(1).map(Number);
    const difference = parts.findIndex((part, index) => part !== current[index]);
    if (difference < 0 || parts[difference] < current[difference]) return;

    const zip = `Deskbreaker-${parts.join('.')}-macos-arm64.zip`;
    if (!Array.isArray(release.assets) || !release.assets.some((asset) =>
      asset?.name === zip && asset.state === 'uploaded')) return;

    download.href = `https://github.com/Hyperrick/deskbreaker/releases/download/${version[0]}/${zip}`;
    versionLabel.textContent = version[0];
  } catch {
    // The verified download embedded in the page remains available.
  }
}

void syncDownload();
