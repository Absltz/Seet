import { apiRequest } from './api.mjs';

const board = '/api/library/board';
const lists = { '/boards': board, '/datasets': '/api/collection', '/reports': '/api/library/reports' };

// One navigation intent at a time. Never persist account data or prefetch a write.
let intent, previousBoard, boardExpiry, generation = 0;

function rememberBoard(owner, result) {
  clearTimeout(boardExpiry);
  previousBoard = { owner, result };
  boardExpiry = setTimeout(() => { previousBoard = null; }, 120000);
}

export function cancelWorkspaceIntent() {
  if (!intent) return;
  clearTimeout(intent.expiry);
  intent.controller.abort();
  intent = null;
}

export function resetWorkspaceReads() {
  generation++;
  cancelWorkspaceIntent();
  clearTimeout(boardExpiry);
  previousBoard = null;
}

async function fetchPage(owner, url, signal) {
  const headers = { 'X-Workspace-Owner': encodeURIComponent(owner) };
  const version = generation;
  const cached = url === board && previousBoard?.owner === owner ? previousBoard.result : null;
  if (cached) headers['X-Board-Revision'] = String(cached.revision);
  const result = await apiRequest(url, undefined, { headers, signal });
  if (signal.aborted || version !== generation) throw new DOMException('请求已取消', 'AbortError');
  if (url === board) {
    // Reuse a snapshot only after the authenticated server confirms its revision.
    if (cached && result.unchanged && result.revision === cached.revision) {
      rememberBoard(owner, cached);
      return cached;
    }
    if (Array.isArray(result.items)) rememberBoard(owner, result);
  }
  return result;
}

export function prepareWorkspaceRead(owner, page, sheetId) {
  const url = page === '/sheets' && sheetId ? '/api/sheets/' + encodeURIComponent(sheetId) : lists[page];
  if (!owner || !url || (intent?.owner === owner && intent.url === url)) return;
  cancelWorkspaceIntent();
  const controller = new AbortController();
  const next = { owner, url, controller };
  intent = next;
  next.expiry = setTimeout(cancelWorkspaceIntent, 2000);
  next.promise = fetchPage(owner, url, AbortSignal.any([controller.signal, AbortSignal.timeout(50000)]));
  next.promise.catch(() => { if (intent === next) cancelWorkspaceIntent(); });
}

export function readWorkspacePage(owner, url, signal = AbortSignal.timeout(50000)) {
  if (intent?.owner !== owner || intent.url !== url) return fetchPage(owner, url, signal);
  const current = intent;
  intent = null;
  clearTimeout(current.expiry);
  const abort = () => current.controller.abort();
  if (signal.aborted) abort();
  signal.addEventListener('abort', abort, { once: true });
  return current.promise.finally(() => signal.removeEventListener('abort', abort));
}
