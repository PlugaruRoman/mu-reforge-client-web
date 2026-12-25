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

    expect(KEYS.length).toBe(4027);
    expect(hashes).toEqual({
      en: 'a3683e9ef7d46f0b',
      bg: 'fa1bfecdcb1ec10b',
      zh: '7f2d7b8af74a7ac5',
      fr: 'b1a65f28b3337f70',
      de: 'acc6d19941478a11',
      it: '4cd5cf97f8107a8e',
      ja: '6a6254fbb03b9117',
      ko: 'aeb9a4b02c0a84c5',
      pl: '934626c323603b87',
      pt: '3874d1f6ec2ec23e',
      ro: 'f9dd72dd6741e33e',
      ru: '6763a26c4784d988',
      es: '4a9b9012e3d7d098',
      th: '6e4fb4bb88d2d9e5',
      vi: '9b11192f93b2c047',
      ar: '40389a94f6cfd716',
      bn: '559e2079471c268d',
      ca: '77f2f5cd5dd33a4b',
      cs: '72ba87dc2ace2f68',
      el: 'f32ef28a6b3f59e6',
      eu: 'fd00f105bffe8465',
      fa: 'ebac0a487ba2ad32',
      fil: '561ac7e0b7140e3d',
      hi: 'c41889577cf2a3b6',
      hu: '69a6acdbfbeba877',
      id: 'fbd73fcde73fe476',
      'sr-Latn': '75bae3eacf8697bd',
      tr: 'b98cc852e571ba0c',
      uk: '139c17178f6ed4fb',
      ur: '95aa660f5d72e380',
      'zh-Hant': 'dc777e77f319cfd0',
    });
  });
});
