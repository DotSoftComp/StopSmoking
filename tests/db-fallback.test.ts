/** Sans fake-indexeddb : `indexedDB` n'existe pas, comme dans certains modes privés. */
import { describe, expect, it } from 'vitest';
import { openRepo } from '../src/db';

describe('tolérance aux pannes', () => {
  it('replie en mémoire avec avertissement quand IndexedDB est indisponible', async () => {
    expect(typeof indexedDB).toBe('undefined');
    const repo = await openRepo();
    expect(repo.mode).toBe('memory');
    expect(repo.warning).toMatch(/IndexedDB/);
    await repo.commit({ meta: { a: 1 } });
    expect((await repo.load()).meta.a).toBe(1);
  });
});
