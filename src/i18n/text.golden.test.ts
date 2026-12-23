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

    expect(KEYS.length).toBe(3927);
    expect(hashes).toEqual({
      en: '168a5a80189a07b0',
      bg: 'f2f1ae663ab66dad',
      zh: '073f24d84197cf6e',
      fr: '4db4eccbea8fb426',
      de: 'f15a47c086d2e426',
      it: '68b6120208dd01ba',
      ja: 'fbfa35bbc5184712',
      ko: '4e315dced5418b8b',
      pl: '3820dd4a0e079e86',
      pt: 'b6dafa44c2ec82fd',
      ro: 'b3d082628143f3f0',
      ru: 'feaab4644f68ea73',
      es: '070cc2249de6562b',
      th: '8d8435b0ebfdce74',
      vi: 'b62e6bccfe0c2b0b',
      ar: '8509e37ac3a773fb',
      bn: '0eb0377b4510310b',
      ca: 'f10c4a0845a3b5e6',
      cs: '62a1c026a68a7a0f',
      el: 'b9afc51ac58b3630',
      eu: 'cc5f8d3723f76af3',
      fa: 'c3a1c40276a32732',
      fil: '4aacc9a3280de563',
      hi: '216c1c43bb129b07',
      hu: 'ca7b9b40843987f5',
      id: 'f2e13d8b64d7ee96',
      'sr-Latn': '7e5b10fd48d704df',
      tr: 'd5332a32ca838dfb',
      uk: '85dc1a0be8153209',
      ur: '2af436ea5e2dd910',
      'zh-Hant': 'e8514bef9cb2fd8e',
    });
  });
});
