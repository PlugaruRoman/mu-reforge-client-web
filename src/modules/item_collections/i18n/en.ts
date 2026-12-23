/** English text of the `item_collections` module. See src/i18n/readme.md. */

const en = {
  'itemCollections.result.unknown': 'This collection does not exist.',
  'itemCollections.result.alreadyFilled': 'This slot is already filled.',
  'itemCollections.result.noItem': 'No suitable item in your inventory.',
  'itemCollections.result.levelTooLow': 'The item level is too low.',
  'itemCollections.result.excellentRequired': 'An Excellent item is required.',
  'itemCollections.result.notAllowed': 'This item cannot be registered.',
  'itemCollections.result.ancientRequired': 'An Ancient set item is required.',
  'itemCollections.result.optionsMissing': 'The item lacks a required option.',
  'itemCollections.reset.done': 'Your collection points are free again.',
  'itemCollections.reset.nothing': 'No points are invested.',
  'itemCollections.reset.noWCoinC': 'Not enough W Coin (C).',
  'itemCollections.reset.noWCoinP': 'Not enough W Coin (P).',
  'itemCollections.reset.noBless': 'Not enough Jewels of Bless.',
  'itemCollections.reset.unknownPayment': 'Unknown payment method.',
};

export default en;

declare module '@/i18n' {
  interface TextOwners {
    'src/modules/item_collections': typeof en;
  }
}
