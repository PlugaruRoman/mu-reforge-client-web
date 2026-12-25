# item_collections

Mu Reforge's Item Collections (our server only, in `versions/shared/reforgeOnlyModules.ts`): the
account registers items into collections (the item is destroyed). Every registered item is one point
of the collection score; the score gives the collection level (0-100, the server's curve); every
level pays bonus points, which the player invests into the stats the server offers (type, value per
point, cap). A collection pays nothing of its own any more, completing one neither. Ported from our
client's `UI/ItemCollections/`, `GameLogic/Reforge/ReforgeItemCollections.cpp` and
`Network/Reforge/ItemCollectionPackets.cpp` (player text: its `docs/reforge/ITEM-COLLECTIONS.md`).

## Public API
- `ItemCollections` (`state.ts`): `collections`, `hasCatalog`, `level` (the last FA 03, or null),
  `planned` (per stat), `pointsLeft`, `invested`, `hasPlan`, `pendingAllocations`, `resetAnswer`;
  `requestList()` (FA 01 out), `register(number, slot)` (FA 02 out), `plan(index, amount)` (+ / +5,
  says `noPointsLeft` / `atCap` when nothing moved), `undo()`, `invest()` (FA 03 out), `reset(payment)`
  (FA 04 out).
- `resetAnswerText(result)`: the line a reset answer shows.
- `catalog.ts` helpers the window reads: `Category` / `CATEGORIES` (Armor, Weapons & Shields,
  Ancient, Jewelry, and the window's own Ready to Add), `SlotFlag`, `has`, `canRegister`,
  `filledCount`, `isComplete`, `registrableCount`, `hasRegistrable`, `visibleIndexes`, `tabHasReady`,
  `levelProgress`, `bonusFormat`, `formatHundredths`, `ResetPayment`, `ResetResult`.

## How it works
- The packets are hand-written on the server (no XML): `catalog.ts` reads and builds them byte for
  byte (S `GameServer/RemoteView/ItemCollections/ItemCollectionViewPlugIn.cs`,
  `GameServer/MessageHandler/ItemCollections/*.cs`). The dispatcher knows the server's from
  `versions/reforge/packets/itemCollections.ts` (`ItemCollectionList`, `ItemCollectionRegisterResult`,
  `ItemCollectionLevel`, `ItemCollectionResetResult`).
- Slots name the item by group and number (no item bytes), so the window draws a plain item of that
  kind with the slot's level, excellent and ancient look.
- The window (`versions/shared/ui/windows/item_collections/`, `;` as in our client) asks for the
  catalog each time it opens (and every 1.5 s while it waits for the first one; entering the world drops the last
  account's and asks ahead); the server answers with FA 01 and FA 03. A click on a green slot (an
  inventory item fits, flag 0x04) asks, after a confirmation, to register: collection, slot and
  inventory slot 0xFF, so the server picks the weakest fitting item. Success plays the get-item sound
  and the server sends the catalog and the level again; a refusal is a red line and the catalog is
  asked for again; "not now" is the server's own chat line.
- Level Rewards: + / +5 only plan (`step`: never under what is invested, never over the cap, never
  more than the points left). Apply sends the planned TOTAL of every stat that gains (FA 03); the
  server refuses the whole request if it asks for more than the earned points, and answers with FA 03
  either way. A new FA 03 keeps the plan while it still fits, else starts again from what is invested.
  Reset frees every invested point for W Coin (C), W Coin (P) or Jewels of Bless (payment 0 / 1 / 2,
  the Soul Points' `SoulResetPayment`); the answer is FA 04 with a `SoulResetResult`, then FA 03.
- Client FA frames reach the server only through a proxy with `BAND=off` (`proxy/clientFrames.ts`
  routes every C1 FA, so FA 03 / FA 04 pass like FA 01 / FA 02); the band module is off on Reforge.

## Packets
- in: C2 FA 01 catalog (bonus count always 0), C1 FA 02 register answer (`RegisterResult`), C2 FA 03
  level (42-byte header, 9-byte stats), C1 05 FA 04 reset answer (`ResetResult`).
- out: C1 04 FA 01 list request, C1 08 FA 02 `[collection u16 LE][slot][inventory slot]`,
  C1 FA 03 `[count]` + `count` x `[type][desired points u16 LE]`, C1 05 FA 04 `[payment]`.

## Depends on / used by
- uses: `session` (sending), `chat` (refusal lines), `controllers/sound`.
- used by: `versions/shared/ui/windows/item_collections/`.

## Not yet
- Collection names show the server's (English) name; our client has a translated table (`ItemColName1-50`).
- The Reforge texts are English in every language but Russian, as in our client (Reforge.en/ru.resx).

## Tests
- `catalog.test.ts`: the catalog, level and answer parsers on bytes written as the C# writer writes
  them (`catalogFrame.ts`, plus one literal FA 03), the four requests, the tabs, `step`, the bonus
  text helpers.
- `net.test.ts`: the listeners fill the state; a refusal asks for the catalog again; planning,
  investing and a reset answer.
- `versions/shared/ui/windows/item_collections/index.test.tsx`: the window draws the tabs, the level
  band, the rows and Level Rewards.
