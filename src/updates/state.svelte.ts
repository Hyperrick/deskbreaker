import { checkForRelease, openLatestRelease } from './release';

type Status = 'idle' | 'checking' | 'current' | 'available' | 'error';

export class ReleaseCheck {
  status = $state<Status>('idle');
  version = $state<string | null>(null);
  dismissed = $state(false);
  openFailed = $state(false);

  async check() {
    if (this.status === 'checking') return;
    this.status = 'checking';
    try {
      const release = await checkForRelease();
      const version = release?.version ?? null;
      if (this.version !== version) this.dismissed = false;
      this.version = version;
      this.status = version ? 'available' : 'current';
    } catch {
      this.status = 'error';
    }
  }

  async open() {
    this.openFailed = false;
    try {
      await openLatestRelease();
    } catch {
      this.openFailed = true;
    }
  }
}
