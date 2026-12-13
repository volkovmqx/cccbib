const LATEST_RELEASE_URL = 'https://api.github.com/repos/volkovmqx/cccbib/releases/latest';
const CACHE_KEY = 'latest_release';
const CACHE_MS = 6 * 60 * 60 * 1000;

const numbers = (version: string) => {
  const match = /^v?(\d+)\.(\d+)\.(\d+)/.exec(version.trim());
  return match ? match.slice(1).map(Number) : null;
};

export function isNewer(latest: string, current: string) {
  const next = numbers(latest);
  const now = numbers(current);
  if (!next || !now) return false;
  const index = next.findIndex((part, position) => part !== now[position]);
  return index >= 0 && next[index] > now[index];
}

function readCache() {
  try {
    const { at, version } = JSON.parse(localStorage.getItem(CACHE_KEY) || '{}');
    return typeof version === 'string' && Date.now() - at < CACHE_MS ? version : null;
  } catch (error) {
    return null;
  }
}

function writeCache(version: string) {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify({ at: Date.now(), version }));
  } catch (error) {
    console.error('Could not cache the latest release', error);
  }
}

export async function latestVersion() {
  const cached = readCache();
  if (cached) return cached;
  try {
    const response = await fetch(LATEST_RELEASE_URL);
    if (!response.ok) return null;
    const { tag_name: tag } = await response.json();
    if (typeof tag !== 'string') return null;
    writeCache(tag);
    return tag;
  } catch (error) {
    return null;
  }
}
