import { isAlreadySaved, parseSavedGrants } from './bookmarks';

describe('parseSavedGrants', () => {
  const row = { recordId: 110, grantIndex: 53688, recordType: 'Funding opportunity', url: '/grant/Nixa-Grant' };

  it('reads recordId as the bookmark id, by grant id and by slug', () => {
    const s = parseSavedGrants({ successCode: 1, favorites: [row] })!;
    expect(s.ids.get(53688)).toBe(110);
    expect(s.slugs.get('nixa-grant')).toBe(110);
  });

  it('skips zero ids and still matches by slug', () => {
    const s = parseSavedGrants({ favorites: [{ ...row, referenceId: 0, grantIndex: null }] })!;
    expect(s.ids.size).toBe(0);
    expect(s.slugs.has('nixa-grant')).toBeTrue();
  });

  it('ignores other record types and rejects failed responses', () => {
    expect(parseSavedGrants({ favorites: [{ ...row, recordType: 'Article' }] })!.ids.size).toBe(0);
    expect(parseSavedGrants({ successCode: 0, favorites: [] })).toBeNull();
    expect(parseSavedGrants({ successCode: 1 })).toBeNull();
  });

  it('detects the already-saved message', () => {
    expect(isAlreadySaved({ successCode: 0, message: 'Already added to "My Favorites"' })).toBeTrue();
    expect(isAlreadySaved({ message: 'Server error' })).toBeFalse();
  });
});
