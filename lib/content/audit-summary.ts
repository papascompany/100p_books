/**
 * 사이트 콘텐츠 변경 감사 요약 (UX P14).
 * 값 전체(최대 100KB)를 감사 로그에 복사하지 않고, 어떤 항목이 바뀌었는지만 남긴다.
 *   - 객체: 추가·삭제·변경된 최상위 키(정렬, 최대 50개)
 *   - 배열: 길이 변화 + 바뀐 위치(최대 50개)
 *   - 이전 값이 없으면(첫 저장) created: true
 */
export interface ContentChangeSummary {
  created: boolean;
  shape: "object" | "array";
  changedKeys?: string[];
  addedKeys?: string[];
  removedKeys?: string[];
  lengthBefore?: number;
  lengthAfter?: number;
  changedIndexes?: number[];
  truncated?: boolean;
}

const LIMIT = 50;

function same(a: unknown, b: unknown): boolean {
  return JSON.stringify(a) === JSON.stringify(b);
}

function cap<T>(list: T[], s: ContentChangeSummary): T[] {
  if (list.length > LIMIT) s.truncated = true;
  return list.slice(0, LIMIT);
}

export function summarizeContentChange(before: unknown, after: unknown): ContentChangeSummary {
  const created = before === undefined || before === null;

  if (Array.isArray(after)) {
    const prev = Array.isArray(before) ? before : [];
    const s: ContentChangeSummary = {
      created,
      shape: "array",
      lengthBefore: Array.isArray(before) ? before.length : 0,
      lengthAfter: after.length,
    };
    const changed: number[] = [];
    for (let i = 0; i < Math.max(prev.length, after.length); i++) {
      if (!same(prev[i], after[i])) changed.push(i);
    }
    s.changedIndexes = cap(changed, s);
    return s;
  }

  const prev =
    before && typeof before === "object" && !Array.isArray(before) ? (before as Record<string, unknown>) : {};
  const next = after && typeof after === "object" ? (after as Record<string, unknown>) : {};
  const s: ContentChangeSummary = { created, shape: "object" };
  const added: string[] = [];
  const removed: string[] = [];
  const changed: string[] = [];
  for (const k of Object.keys(next).sort()) {
    if (!(k in prev)) added.push(k);
    else if (!same(prev[k], next[k])) changed.push(k);
  }
  for (const k of Object.keys(prev).sort()) if (!(k in next)) removed.push(k);
  s.changedKeys = cap(changed, s);
  s.addedKeys = cap(added, s);
  s.removedKeys = cap(removed, s);
  return s;
}
