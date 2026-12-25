import { EventBus } from '@/core/eventBus';
import { parseRegisterResult, parseResetResult } from './catalog';
import { ItemCollections } from './state';

/** Registers this module's packet listeners (see ../module.ts). */
export function installNet(): void {
  // C2 FA 01 (S RemoteView/ItemCollections/ItemCollectionViewPlugIn.cs `ShowItemCollectionsAsync`).
  EventBus.on('ItemCollectionList', packet => ItemCollections.catalogReceived(packet));

  // C1 FA 02 (`ShowRegisterResultAsync`).
  EventBus.on('ItemCollectionRegisterResult', packet => {
    const answer = parseRegisterResult(packet);
    if (answer) ItemCollections.registerAnswered(answer.result);
  });

  // C2 FA 03, the collection level with its stats (`ShowItemCollectionLevelAsync`): after the catalog,
  // a registration, an allocation or a reset, and on entering the world.
  EventBus.on('ItemCollectionLevel', packet => ItemCollections.levelReceived(packet));

  // C1 FA 04, the answer to a paid re-distribution (`ShowItemCollectionResetResultAsync`).
  EventBus.on('ItemCollectionResetResult', packet => {
    const result = parseResetResult(packet);
    if (result !== null) ItemCollections.resetAnswered(result);
  });

  // Entering the world: nothing of the account before, and the catalog is asked for ahead, so the window opens with it.
  const enteredWorld = () => {
    ItemCollections.forget();
    ItemCollections.requestList();
  };
  EventBus.on('CharacterInformation', enteredWorld);
  EventBus.on('CharacterInformationExtended', enteredWorld);

  EventBus.on('wsClosed', () => ItemCollections.forget());
}
