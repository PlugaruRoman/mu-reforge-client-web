import { createHash } from 'crypto';
import { describe, expect, it } from 'vitest';
import { EN_TEXT, i18n, t, type TextKey } from './index';

/**
 * Pins what `t(key)` returns for every key in every language, switching the
 * language through the engine, plus each language's selector metadata. Moving
 * text between files must leave every hash as it is.
 */

const KEYS = (Object.keys(EN_TEXT) as TextKey[]).sort();

function languageHash(code: string): string {
  i18n.setLanguage(code);
  expect(i18n.language).toBe(code);

  const layer = i18n.current;
  const pack = layer.dataPack;
  const hash = createHash('sha256');
  hash.update(
    JSON.stringify([
      layer.name, layer.code, layer.aliases ?? [], layer.label, layer.region, layer.font ?? '',
      pack ? [pack.folder, pack.suffix, pack.encoding ?? '', !!pack.repairs, !!pack.itemNames, !!pack.dialogPages] : null,
    ])
  );
  for (const key of KEYS) hash.update(`${key}\t${t(key)}\t${i18n.translated(key)}\n`);
  return hash.digest('hex').slice(0, 16);
}

describe('text golden', () => {
  it('every key reads the same line in every language', () => {
    const was = i18n.language;
    const hashes = Object.fromEntries(i18n.languages.map(l => [l.code, languageHash(l.code)]));
    i18n.setLanguage(was);

    expect(KEYS.length).toBe(3873);
    expect(hashes).toEqual({
      en: '12107937eccee9aa',
      bg: '288960b5c95e1b28',
      zh: 'f88f43fb5e56f536',
      fr: 'cb60669e7f63a603',
      de: '7445aa5f363c4d05',
      it: '76ff434d5f60bc25',
      ja: '1dae08fd904327f9',
      ko: 'a5474bb0027f989d',
      pl: '8f66a22382bc8999',
      pt: 'a4b2ef8659b1e8b3',
      ro: '237359a1bce0de0f',
      ru: '213f53a7f8be42e9',
      es: '08dc107fa414244a',
      th: '5aaeea65b40deb34',
      vi: 'c97d171f3dcfd457',
      ar: '555cfbb30b8d879a',
      bn: '7e0df81651d0f725',
      ca: '827bef47be96af68',
      cs: '258c5e5e29089318',
      el: '39f3fa027cb281e2',
      eu: 'f076c37d3af31dc4',
      fa: 'c31c952128431f83',
      fil: '0c20e69ace0e3ac9',
      hi: '89596578b0e2044b',
      hu: '2aafbbcb685c193a',
      id: '6952cb5ad5be5432',
      'sr-Latn': 'dd8dd6496e51032b',
      tr: 'ff3c76847c188367',
      uk: '6e08876b095ca850',
      ur: '159622dbf5ac6ec8',
      'zh-Hant': 'e1d6e8ea6bff5563',
    });
  });
});
