// Index order is tied to both the catalog and the exact coastline geometry.
// Reordering or replacing either input invalidates the precomputed result.
import { classifier } from './model.js';
export const algorithm = 'coast-v1';

export async function signature(raw, geo, codes) {
  const input = [algorithm, raw.features.map((f) => [f?.id, f?.geometry?.coordinates]), geo, codes];
  const bytes = new TextEncoder().encode(JSON.stringify(input));
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest), (v) => v.toString(16).padStart(2, '0')).join('');
}

export function assignCodes(points, geo) {
  const assign = classifier(geo);
  return points.map((p) =>
    Array.isArray(p) && p.length >= 2 && p.slice(0, 2).every(Number.isFinite) ? assign(p) : null,
  );
}

export async function verifiedCodes(raw, geo, index) {
  if (
    !index ||
    !globalThis.crypto?.subtle ||
    index.codes?.length !== raw.features.length ||
    typeof index.codes !== 'string' ||
    !/^[0-4]+$/.test(index.codes)
  )
    return null;
  if (index.signature !== (await signature(raw, geo, index.codes))) return null;
  return Uint8Array.from(index.codes, Number);
}

export async function regionCodes(raw, geo, index) {
  const codes = await verifiedCodes(raw, geo, index).catch(() => null);
  if (codes) return codes;
  // Only changed inputs, contexts without Web Crypto or missing index files reach here.
  const points = raw.features.map((f) => f?.geometry?.coordinates);
  if (typeof Worker !== 'undefined') {
    let worker;
    try {
      worker = new Worker(new URL('./region-worker.js', import.meta.url), { type: 'module' });
      return await new Promise((resolve, reject) => {
        worker.onmessage = (e) => resolve(e.data);
        worker.onmessageerror = worker.onerror = reject;
        worker.postMessage({ points, geo });
      });
    } catch {
      /* CSP or a browser without module workers: keep the original classifier. */
    } finally {
      worker?.terminate();
    }
  }
  return assignCodes(points, geo);
}
