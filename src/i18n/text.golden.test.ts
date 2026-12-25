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

    expect(KEYS.length).toBe(4073);
    expect(hashes).toEqual({
      en: '7515399188a65e72',
      bg: 'c25683e63d03fdf8',
      zh: '3290f49933811cf4',
      fr: '5a2e23fb9c48a770',
      de: '6418e8d396858cf2',
      it: 'ef8d78ae05ae65a2',
      ja: 'bd03210cd6231209',
      ko: 'a775fdbd1af0719b',
      pl: 'a116e219d2f1a16e',
      pt: 'c95aa1f7c7c940f4',
      ro: '927e390e2beb704f',
      ru: '637b7c1384fa7380',
      es: '3f5b9850fe41bf7f',
      th: 'e044b0179b347e42',
      vi: '3c1558b79442ea26',
      ar: 'e61d435df85317a9',
      bn: 'cacf888eb2308f6d',
      ca: '0ab0fd37c201e60d',
      cs: '285a1384cbc1a794',
      el: '874c9d56a1c1bde2',
      eu: 'ddf32c7f0e63cc0c',
      fa: '33d8808591cc8925',
      fil: '568c0ec2b54421a2',
      hi: '10beb7fe1bf35f26',
      hu: 'ddd31ad124a3f9fe',
      id: 'b9c1c8488fbc79e8',
      'sr-Latn': '71a879dce91c8c5f',
      tr: 'dd1898dff65dda6b',
      uk: 'f7dfd97ad51a783a',
      ur: 'ad484ec6086d28b7',
      'zh-Hant': '21b9bfb8f8cd8a7e',
    });
  });
});
