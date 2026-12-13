import { useEffect, useState } from 'react';
import { isWebOS } from '@/shared/lib';
import { isNewer, latestVersion } from './update';

export function useUpdateAvailable() {
  const [version, setVersion] = useState<string | null>(null);

  useEffect(() => {
    if (!isWebOS()) return undefined;
    let cancelled = false;
    latestVersion().then((tag) => {
      if (!cancelled && tag && isNewer(tag, APP_VERSION)) setVersion(tag.replace(/^v/, ''));
    });
    return () => { cancelled = true; };
  }, []);

  return version;
}
