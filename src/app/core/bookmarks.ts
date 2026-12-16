import { friendlyUrl } from './grant-utils';

/* =====================================================
   SAVED GRANTS (GET /Bookmark/GetBookmarks ka response)
   Row: { recordId, grantIndex, recordType, title, url, image }
   - grantIndex = grant ka id
   - recordId   = bookmark ka id (remove ke liye)
   Kabhi grant id nahi milta / match nahi karta, isliye url ke slug se bhi pehchante hain.
   ===================================================== */
export interface SavedGrants {
  ids: Map<number, number>; // grant id -> bookmark id (0 = pata nahi)
  slugs: Map<string, number>; // url slug -> bookmark id (0 = pata nahi)
}

// Pehla valid (> 0) number. "0", null, encrypted text chhod do
function firstId(...values: unknown[]): number {
  return values.map(Number).find((n) => Number.isFinite(n) && n > 0) ?? 0;
}

export function slugKey(url?: string): string {
  return friendlyUrl(url).toLowerCase();
}

// null = API fail / list nahi mili. Isse "kuch saved nahi" mat samajhna.
export function parseSavedGrants(res: any): SavedGrants | null {
  const list: any[] | undefined = [
    res?.favorites,
    res?.bookmarks,
    res?.result,
    res?.data,
    res?.item1,
  ].find((x) => Array.isArray(x));
  if (!list || (res?.successCode != null && Number(res.successCode) !== 1)) return null;

  const saved: SavedGrants = { ids: new Map(), slugs: new Map() };
  for (const it of list) {
    // Sirf grants (articles / videos wale bookmarks chhod do)
    const type = String(it?.recordType ?? it?.refType ?? '').trim();
    if (type && !/funding|grant|^op$/i.test(type)) continue;

    const grantId = firstId(
      it?.referenceId,
      it?.referenceID,
      it?.grantIndex,
      it?.grantId,
      it?.recordIndex,
    );
    const bookmarkId = firstId(it?.bookmarkId, it?.favoriteId, it?.favouriteId, it?.recordId, it?.id);
    const slug = slugKey(it?.url);

    if (grantId) saved.ids.set(grantId, bookmarkId);
    if (slug) saved.slugs.set(slug, bookmarkId);
  }
  return saved;
}

// Server "Already added" bole to grant saved hi hai, ye error nahi hai
export function isAlreadySaved(res: any): boolean {
  return /already/i.test(String(res?.message ?? ''));
}
