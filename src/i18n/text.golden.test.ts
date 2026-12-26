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

    expect(KEYS.length).toBe(4104);
    expect(hashes).toEqual({
      en: 'fbfbbcc434acd403',
      bg: 'd07fc4cce5f391da',
      zh: '68e50e067e00037a',
      fr: '688894ce8c4050ea',
      de: '80ace0e761f765bb',
      it: 'be49b06b5e947930',
      ja: '5243049f17a8753b',
      ko: 'fb2858671079ae8f',
      pl: '12e69e8c72387d8b',
      pt: 'cc02346aff12867e',
      ro: '7253fde5d311efc2',
      ru: '2ae6646dbec9bdc3',
      es: '03b0d0ef34e41b8a',
      th: '694c8bcf8c5504d2',
      vi: '29593b2dc2daba38',
      ar: 'd0753c3ab8464332',
      bn: '6019d3eb6419213a',
      ca: '90867594c367d582',
      cs: '730a03c85cbbe67f',
      el: '4ff8512f3c07c44f',
      eu: 'ef4e5b8856564208',
      fa: '852fdddddc55dd7f',
      fil: 'b9c5d553f097c263',
      hi: '1c5409d8ceb5e6d8',
      hu: 'd48b5db2b8d1974d',
      id: '4647ff4e07f56d0b',
      'sr-Latn': '1e3807a04ac2dc68',
      tr: 'a8ab7dd9cf9c7078',
      uk: '88332caae6089734',
      ur: 'c7cc8337116c93ee',
      'zh-Hant': '29f4cd7a55f623ef',
    });
  });
});
