import { expect, test, vi } from 'vitest';
import { isNewer, latestVersion } from './update';

const release = (body: unknown, status = 200) => vi.fn().mockResolvedValue(new Response(JSON.stringify(body), { status }));

test.each([
  ['v1.3.0', '1.2.0', true],
  ['1.2.1', '1.2.0', true],
  ['v2.0.0', '1.9.9', true],
  ['v1.10.0', '1.9.0', true],
  ['v1.2.0', '1.2.0', false],
  ['v1.1.9', '1.2.0', false],
  ['v1.2.0', '1.2.1', false],
  ['v1.3.0-beta', '1.2.0', true],
  ['draft', '1.2.0', false],
  ['v1.3.0', 'test', false],
])('%s is newer than %s: %s', (latest, current, expected) => {
  expect(isNewer(latest, current)).toBe(expected);
});

test('the latest release comes from GitHub and is kept for six hours', async () => {
  vi.useFakeTimers();
  const fetchMock = release({ tag_name: 'v1.3.0' });
  vi.stubGlobal('fetch', fetchMock);
  expect(await latestVersion()).toBe('v1.3.0');
  expect(fetchMock).toHaveBeenCalledWith('https://api.github.com/repos/volkovmqx/cccbib/releases/latest');
  expect(await latestVersion()).toBe('v1.3.0');
  expect(fetchMock).toHaveBeenCalledTimes(1);
  vi.advanceTimersByTime(6 * 60 * 60 * 1000 + 1);
  fetchMock.mockResolvedValue(new Response(JSON.stringify({ tag_name: 'v1.4.0' })));
  expect(await latestVersion()).toBe('v1.4.0');
  expect(fetchMock).toHaveBeenCalledTimes(2);
});

test.each([
  ['an error status', release({ tag_name: 'v1.3.0' }, 403)],
  ['a reply without a tag', release({ name: 'Release' })],
  ['a tag that is not text', release({ tag_name: 3 })],
  ['an unreadable reply', vi.fn().mockResolvedValue(new Response('<html>'))],
  ['no connection', vi.fn().mockRejectedValue(new Error('offline'))],
])('there is no version after %s', async (_name, fetchMock) => {
  vi.stubGlobal('fetch', fetchMock);
  expect(await latestVersion()).toBeNull();
  expect(localStorage.getItem('latest_release')).toBeNull();
});

test.each(['{broken', 'null', JSON.stringify({ version: 'v1.3.0' }), JSON.stringify({ at: 1, version: 3 })])('a damaged or stale saved release (%s) is asked for again', async (saved) => {
  localStorage.setItem('latest_release', saved);
  vi.stubGlobal('fetch', release({ tag_name: 'v1.5.0' }));
  expect(await latestVersion()).toBe('v1.5.0');
});

test('a release is still returned when it cannot be saved', async () => {
  vi.spyOn(console, 'error').mockImplementation(() => {});
  vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('full'); });
  vi.stubGlobal('fetch', release({ tag_name: 'v1.3.0' }));
  expect(await latestVersion()).toBe('v1.3.0');
  expect(console.error).toHaveBeenCalledWith('Could not cache the latest release', expect.any(Error));
});
