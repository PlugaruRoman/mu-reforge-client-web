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

    expect(KEYS.length).toBe(4004);
    expect(hashes).toEqual({
      en: '060dbc5f9d63a745',
      bg: '7bfecd683cb7cd93',
      zh: '943a1a365e13eaba',
      fr: '4dad11faa0bb8676',
      de: 'd16e303e049ff67c',
      it: '0efdf529d76c69a2',
      ja: '03b492bde8f29349',
      ko: '8c9ba9e717262560',
      pl: '111c5e2160d6309e',
      pt: '9bb0515416abab6b',
      ro: '4a3cfa342c70d3f2',
      ru: '19a19e7d7e61a03a',
      es: '5b347f55809aa971',
      th: 'e202c7fda4dfea11',
      vi: 'a7b0ccad1b414c53',
      ar: 'cfff97e8f406253d',
      bn: 'b29276fbf96278be',
      ca: 'dc58996146854738',
      cs: '4b6a237b42477353',
      el: '742305c71786d785',
      eu: 'c70b41c9c1dd1e3b',
      fa: '13b75620cc4d7264',
      fil: '6dccc270fab3681c',
      hi: 'a3bb84aef73dfabe',
      hu: '5957ba7568d5842c',
      id: '2fc24532d56d0c9e',
      'sr-Latn': '570371db31a82704',
      tr: '6d7d210823a90708',
      uk: 'ac74bf135f65af7a',
      ur: '5a99118026254e72',
      'zh-Hant': '17ea2cbd085fe440',
    });
  });
});
