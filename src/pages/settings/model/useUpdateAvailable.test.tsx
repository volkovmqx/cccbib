import { renderHook, waitFor } from '@testing-library/react';
import { expect, test, vi } from 'vitest';
import { useUpdateAvailable } from './useUpdateAvailable';

const release = (tag: string) => vi.fn().mockResolvedValue(new Response(JSON.stringify({ tag_name: tag })));

test('a newer release is reported on webOS without the v', async () => {
  vi.stubGlobal('PalmServiceBridge', class {});
  vi.stubGlobal('APP_VERSION', '1.2.0');
  vi.stubGlobal('fetch', release('v1.3.0'));
  const { result } = renderHook(() => useUpdateAvailable());
  expect(result.current).toBeNull();
  await waitFor(() => expect(result.current).toBe('1.3.0'));
});

test.each(['v1.2.0', 'v1.1.0'])('nothing is reported while %s is not newer', async (tag) => {
  vi.stubGlobal('PalmServiceBridge', class {});
  vi.stubGlobal('APP_VERSION', '1.2.0');
  const fetchMock = release(tag);
  vi.stubGlobal('fetch', fetchMock);
  const { result } = renderHook(() => useUpdateAvailable());
  await waitFor(() => expect(fetchMock).toHaveBeenCalled());
  await new Promise((resolve) => setTimeout(resolve, 0));
  expect(result.current).toBeNull();
});

test('nothing is reported when the check fails', async () => {
  vi.stubGlobal('PalmServiceBridge', class {});
  vi.stubGlobal('APP_VERSION', '1.2.0');
  const fetchMock = vi.fn().mockRejectedValue(new Error('offline'));
  vi.stubGlobal('fetch', fetchMock);
  const { result } = renderHook(() => useUpdateAvailable());
  await waitFor(() => expect(fetchMock).toHaveBeenCalled());
  await new Promise((resolve) => setTimeout(resolve, 0));
  expect(result.current).toBeNull();
});

test('a browser does not ask GitHub', async () => {
  vi.stubGlobal('APP_VERSION', '1.2.0');
  const fetchMock = release('v9.0.0');
  vi.stubGlobal('fetch', fetchMock);
  const { result } = renderHook(() => useUpdateAvailable());
  await new Promise((resolve) => setTimeout(resolve, 0));
  expect(fetchMock).not.toHaveBeenCalled();
  expect(result.current).toBeNull();
});

test('a reply that arrives after the page was left is ignored', async () => {
  vi.stubGlobal('PalmServiceBridge', class {});
  vi.stubGlobal('APP_VERSION', '1.2.0');
  let answer: (response: Response) => void = () => {};
  vi.stubGlobal('fetch', vi.fn().mockReturnValue(new Promise<Response>((resolve) => { answer = resolve; })));
  const { result, unmount } = renderHook(() => useUpdateAvailable());
  unmount();
  answer(new Response(JSON.stringify({ tag_name: 'v1.3.0' })));
  await new Promise((resolve) => setTimeout(resolve, 0));
  expect(result.current).toBeNull();
});
