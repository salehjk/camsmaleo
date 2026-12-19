import type { FilterMode, ScannedDocument, ScannedPage } from '../types/scanner';

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1).replace('.', ',')} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2).replace('.', ',')} MB`;
}

export function formatDocumentDate(timestamp: number): string {
  const d = new Date(timestamp);
  const months = [
    'Jan',
    'Feb',
    'Mar',
    'Apr',
    'Mei',
    'Jun',
    'Jul',
    'Agu',
    'Sep',
    'Okt',
    'Nov',
    'Des',
  ];
  const day = String(d.getDate()).padStart(2, '0');
  const month = months[d.getMonth()];
  const year = d.getFullYear();
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return `${day} ${month} ${year} · ${hh}:${mm}`;
}

export function getDocumentSizeBytes(doc: ScannedDocument): number {
  return doc.pages.reduce((sum, p) => sum + Math.max(24000, p.estimatedBytes), 0);
}

export function getTotalStorageBytes(docs: ScannedDocument[]): number {
  return docs.reduce((sum, doc) => sum + getDocumentSizeBytes(doc), 0);
}

export function filterDocuments(
  docs: ScannedDocument[],
  query: string,
  folder?: string
): ScannedDocument[] {
  const q = query.trim().toLowerCase();
  return docs
    .filter((doc) => {
      if (folder && folder !== 'Semua' && doc.folder !== folder) return false;
      if (!q) return true;
      const inTitle = doc.title.toLowerCase().includes(q);
      const inFolder = doc.folder.toLowerCase().includes(q);
      const inTags = doc.tags.some((t) => t.toLowerCase().includes(q));
      return inTitle || inFolder || inTags;
    })
    .sort((a, b) => b.updatedAt - a.updatedAt);
}

export function applyFilterToAllPages(
  doc: ScannedDocument,
  filter: FilterMode
): ScannedDocument {
  return {
    ...doc,
    updatedAt: Date.now(),
    pages: doc.pages.map((p) => ({
      ...p,
      filter,
      processedDataUrl: undefined,
    })),
  };
}

export function reorderDocumentPages(
  pages: ScannedPage[],
  fromIndex: number,
  toIndex: number
): ScannedPage[] {
  if (
    fromIndex < 0 ||
    toIndex < 0 ||
    fromIndex >= pages.length ||
    toIndex >= pages.length ||
    fromIndex === toIndex
  ) {
    return pages;
  }
  const next = [...pages];
  const [moved] = next.splice(fromIndex, 1);
  next.splice(toIndex, 0, moved);
  return next;
}

export function rotatePage90(page: ScannedPage): ScannedPage {
  const nextRot = ((page.rotation + 90) % 360) as 0 | 90 | 180 | 270;
  return {
    ...page,
    rotation: nextRot,
    processedDataUrl: undefined,
  };
}

export function mergeDocuments(
  docsToMerge: ScannedDocument[],
  mergedTitle: string,
  folder = 'Umum'
): ScannedDocument {
  const now = Date.now();
  const combinedPages: ScannedPage[] = docsToMerge.flatMap((doc, dIdx) =>
    doc.pages.map((p, pIdx) => ({
      ...p,
      id: `merged-${now}-${dIdx}-${pIdx}`,
    }))
  );
  const paperSize = docsToMerge[0]?.paperSize ?? 'A4';
  const uniqueTags = Array.from(new Set(docsToMerge.flatMap((d) => d.tags)));

  return {
    id: `doc-merged-${now}`,
    title: mergedTitle.trim() || `Gabungan PDF (${combinedPages.length} Hal)`,
    folder,
    tags: uniqueTags,
    createdAt: now,
    updatedAt: now,
    paperSize,
    pages: combinedPages,
  };
}

export function splitDocumentIntoParts(
  doc: ScannedDocument,
  splitAfterPageIndex: number
): [ScannedDocument, ScannedDocument] | null {
  if (splitAfterPageIndex < 0 || splitAfterPageIndex >= doc.pages.length - 1) {
    return null;
  }
  const now = Date.now();
  const part1Pages = doc.pages.slice(0, splitAfterPageIndex + 1);
  const part2Pages = doc.pages.slice(splitAfterPageIndex + 1);

  return [
    {
      ...doc,
      id: `doc-split-a-${now}`,
      title: `${doc.title} (Bagian 1)`,
      createdAt: now,
      updatedAt: now,
      pages: part1Pages,
    },
    {
      ...doc,
      id: `doc-split-b-${now + 1}`,
      title: `${doc.title} (Bagian 2)`,
      createdAt: now + 1,
      updatedAt: now + 1,
      pages: part2Pages,
    },
  ];
}
