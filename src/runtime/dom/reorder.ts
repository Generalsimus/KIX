/**
 * The longest increasing run of old positions (ignoring -1): those items keep their place when a
 * list changes, everything else moves. O(n log n). Returns 1 for every position that stays.
 */
export function longestIncreasing(a: Int32Array): Uint8Array {
  const n = a.length;
  const stay = new Uint8Array(n);
  const prev = new Int32Array(n);
  const tails: number[] = [];
  for (let i = 0; i < n; i++) {
    const v = a[i]!;
    if (v < 0) continue;
    let lo = 0;
    let hi = tails.length;
    if (hi !== 0 && a[tails[hi - 1]!]! < v) {
      lo = hi;
    } else {
      while (lo < hi) {
        const mid = (lo + hi) >> 1;
        if (a[tails[mid]!]! < v) lo = mid + 1;
        else hi = mid;
      }
    }
    prev[i] = lo > 0 ? tails[lo - 1]! : -1;
    tails[lo] = i;
  }
  for (let i = tails.length === 0 ? -1 : tails[tails.length - 1]!; i >= 0; i = prev[i]!) stay[i] = 1;
  return stay;
}
