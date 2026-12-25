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

    expect(KEYS.length).toBe(4013);
    expect(hashes).toEqual({
      en: '086327f4cd553a4f',
      bg: '36da1f72201b3c72',
      zh: 'cd6fdbb229651d8c',
      fr: '863fd873b7f3b090',
      de: 'dd38b6f6b34e5d9f',
      it: 'a4bdd46453bd37f9',
      ja: '670c206094e7dd6a',
      ko: '6a7e3aa258d501d6',
      pl: 'dcb037e46df7ea72',
      pt: '2473c34c1214e7ea',
      ro: '9bd23028798a1e1d',
      ru: '120c9f88b262ec66',
      es: 'f553c1daa81cb10b',
      th: '44c8656823584ec9',
      vi: 'a19ba2c9bdd1ab58',
      ar: 'aeb201be2db5e6d6',
      bn: '40e0e5df447a377f',
      ca: 'c7e5e099bcfb7023',
      cs: 'ea18406f0421e673',
      el: 'f671af9e5c961913',
      eu: '04a8227af8730ad6',
      fa: 'af86ad18c66f1f0c',
      fil: 'c2fe5f52384ef475',
      hi: '1d9b056ff3edb263',
      hu: 'f5c8ab2f564316bf',
      id: '5e394f332bdf0315',
      'sr-Latn': '6e561597eba9a4eb',
      tr: 'cd3e0ca9ab81d369',
      uk: '19cb144250b833ab',
      ur: 'd48ffbea9502f0be',
      'zh-Hant': 'cac333f7dfb468ac',
    });
  });
});
