# reforge items

Our items: the ones our server defines that Season 6's files lack, and our names for stock items. They
are laid over Season 6's in the one item registry when the Mu Reforge version loads.

```
<group>/<item>.ts     one item, written by tools/reforgeItems.ts (do not edit, rerun the tool)
all.ts                finds them and adds them to versions/shared/items' registry
```

## Public API
- `reforgeItems` (`all.ts`): every record here. Importing `all.ts` (from `../index.ts`) adds them to
  `items` (`versions/shared/items/all.ts`); a record with a stock item's group and index replaces it.

## How it works
- The source is our C++ client's item tables (`mu-reforge-client-next/src/bin/Data/Items/GroupNN_*.json`
  and `Items/Models/*.json`); the new client has no `Item_eng.bmd`. `tools/reforgeItems.ts` fills each
  group's column layout (the stock files' Item.txt header) from those rows.
- New items (106): the Olympiad Hero weapons, wings and capes (and their stage 1), the 4th wings, the
  Tigris set (104 in groups 7, 8, 9, 11), the socket spheres 12/71-74, the shop's small wings
  12/130-135, event tickets 13/46-48 and 13/125, the Talisman of Mobility 13/70 (stock model `Item/PartCharge5/potalcharm.glb`), and group 14's shop, flower event, wing craft, zen box,
  jewel and socket gem items, the Ancient Soul Stone 14/178 (S `AncientSmith.cs`, `Item/AncientGem.glb`), the muun
  pets 13/150-155 (`Item/Muun/*.glb`) and the Jewel of Nightmare 14/179 (`Item/JewelOfNightmare.glb`, S `MuunPets.cs`),
  and the Divine Horses 13/156-161 (one model, `Item/DivineHorse/Divine_Horse.glb`: our client's
  `Data/Item/DivineHorse/Divine_Horse.bmd`, converted with its seven actions by `tools/bmdToGlb.ts`), and the
  Imperial socket items: the Rage Fighter's Imperial Claw 0/40, the Summoner's Imperial Book 5/24 and the Dark
  Lord's Imperial Shield 6/22 (S `Weapons.cs` `CreateImperialWeapons`, `Armors.cs` `CreateImperialShield`;
  `Item/ImperialClaw.glb`, `ImperialBook.glb`, `ImperialShield.glb`), socketable through the version's
  `extraSocketItems`, and Ignaroth's Ring 13/200 (S `Items/Jewelery.cs` `CreateIgnarothRing`, `Item/IgnarothRing.glb`):
  the weekly guild boss's Ring of Fire on its own model, and the Guild Seal 14/180 (S `GameLogic/GuildLevels`, `Item/GuildSeal.glb`), which pays for the
  guild skills: a yellow jewel like the Jewel of Nightmare. Vharzul's pendants 13/201 (Wrath, `Like` the Pendant of Fire
  13) and 13/202 (Sorcery, `Like` the Pendant of Ice 25) (S `Items/Jewelery.cs` `CreateVharzulPendants`,
  `Item/VharzulPendant.glb`): the second weekly boss's elemental pendants on their own model. The Sanctuary Ticket
  14/181 (the Town Portal Scroll's model; +1 Icarus, +2 Karutan) and its parts, the Sanctuary Scrap 14/182 (the
  Suspicious Scrap of Paper's `Item/doubt_paper.glb`) and the Keeper's Key 14/183 (the Devil's Key's `Item/Devil01.glb`)
  (S `GameLogic/Sanctuary/SanctuaryConstants.cs`, `Events/SanctuaryInitializer.cs`).
  Each was checked against the server's initializers (S
  `Persistence/Initialization/VersionSeasonSix/Items/*.cs`, `GameLogic/Olympiad/OlympiadHeroItems.cs`);
  client-only rows (lucky items 62-72, "-J" items, cash shop items the server does not sell, the rings
  13/107-115 whose server block is commented out) are left out.
- Renamed (47): the armour sets 39, 42, 43, 44, 47, 48, 51, 53 (Violent Wind, Demonic, Storm Blitz,
  Eternal Wing, Phantom, Destroy, Royal, Merlin) and the sticks 5/18-20, written whole from our row on
  the stock model: Merlin (53) also changed size (armour 2x3), classes and requirements. The five
  Archangel weapons 0/19, 2/13, 4/18, 5/10, 5/36 too: their damage and magic power are below the top
  weapons (S `ArchangelWeaponsBelowTopGearUpdateSeason6`). The scroll 15/15 is the Soul Master's Scroll of
  Soul Barrier (rank 2), where Season 6 has the Dark Wizard's Mana Shield (S `Items/Scrolls.cs`).
- Models Season 6's tree lacks are converted from our client into Mu Reforge's own tree,
  `public/game-assets-reforge/Item/` and `Player/` (`../data/assets.ts`), under the stock folder names
  (`szModelFolder: 'Item/'`): the version reads a file its tree lists from there and every other one from
  Season 6's, so Season 6's tree stays stock. The rest point at the stock GLBs.
- Extra fields our client draws by (`ItemRecord` in `src/controllers/items/item.ts`):
  - `Wing`: a wing the wing table does not name (`actors/wings.ts` builds its spec). `link` is
    `TurnCloak` (client `Render/Items/Reforge/ReforgeCloaks.cpp`): Control Cloak, Referre Cloak and the
    Hero capes hang from the wing bone turned half round, the Hero capes 13 cm in. `fast` is
    `IsFastWingModel`. The shop capes 12/130 and 12/135 are `clothOnly`: `versions/shared/cloaks` hangs them as MuMain's
    small Cape of Lord (100 x 100) and Little Warrior's Cloak (150 x 130).
  - `BoneGlow`: `ApplyBoneGlow` (`ReforgeItemEffects.cpp`): a pulsing flare01 on every second bone of a
    wing in its class colour, on every bone of a Hero weapon with Shiny02 stars at grip and tip. Wings
    draw it through `wings.ts`, carried weapons through `item_fx/itemLooks.ts`.
  - `WornModels`: the Hero Claw's worn pair `HeroClaw_R` / `HeroClaw_L` and the Imperial Claw's
    `ImperialClaw_R` / `ImperialClaw_L` (`HeroClawHands.cpp`).
  - `Launcher`: the Hero bows (25, 27) and crossbows (26, 28), past the original's launcher numbers. Read
    by `actors/weaponClass.ts` `isBow` / `isCrossbow`, which the hero's damage (`modules/hero/characterStats.ts`)
    and the ammunition check and reload (`combat/weaponRange.ts`) use: bows want arrows, crossbows bolts, as
    the server's `IsBowEquipped` (slot 1) / `IsCrossBowEquipped` (slot 0) say (S `Items/Weapons.cs`).
  - `Wing.cloth`: the Hero Cape worn by a Dark Lord or Rage Fighter (`HeroCapeCloth.cpp`): his cape's cloth
    (the Cape of Emperor's or Overrule's shape, heavy) in the texture of the model's hanging mesh 0
    (`Data-reforge/Item/Cape_Bronze25_0.OZT`), that mesh hidden on the model (`playerObject.setWingsAsync`),
    and the set rebuilt when it goes on or off (`versions/shared/cloaks`).
  - `Jewel`: the rows our tables tag `jewel` (Skill, Luck, Chaos Assembly, Sea, the Ancient Soul Stone):
    `isJewel` takes them, so MU Helper picks them, the drop sound filter counts them and their names are yellow.
  - `Follower`: the muun pets 13/150-155 (`IsMuunPet`, `MUUN_PETS` in the tool): no pet.bmd record, so they walk
    next to their owner as the Pet Panda does, on their own model at scale 0.9 (`PetProcess::LoadData`,
    `w_PetProcess.cpp`); `controllers/pets` `petSpec` builds the spec.
  - `Mount`: the Divine Horses 13/156-161 (`IsDivineHorse`, `DIVINE_HORSES` in the tool; `ReforgeDivineHorse.h`): ridden
    by the Dark Lord like the Dark Horse on their own model at scale 1 (`MountScale`). `blurBone` is "Bip001 Head"
    (Earthshake's blur, `DarkHorseBonesOf` in GOBoid.cpp), `lights` the model's light sprites (`DivineHorseLights`)
    on the bones it has. `controllers/pets` `petSpec` / `mountKind` / `ridesDarkHorse` read it.
  - `Label`: our ground name colour (`UI/Reforge/ReforgeGroundItemLabel.cpp`, `GROUND_LABELS` in the tool), bold:
    jewel yellow for Skill, Luck, Chaos Assembly and the Ancient Soul Stone, orange for the spirit stones and
    Garuda's Feather and Flame, cyan for the Jewel of Sea and the Socket Gem.
  - `Like`: the stock index of its group whose number rules it follows (`LIKE` in the tool): Ignaroth's Ring is a
    Ring of Fire (21), so `item_rules` `ruleIndex` gives it the ring's defensive excellent lines, "Increase Attribute
    Damage" and the bag's ring sorting. Its Jewel of Sea upgrade is `modules/inventory/reforgeJewels.ts`.
  - `Pose`: the model JSON's `inventory` / `ground` transforms (`OWN_POSES` in the tool), for a model the stock pose of
    its `Like` does not fit (Ignaroth's Ring is about five times the Ring of Fire): read by `actors/itemIcon.ts` and
    `actors/itemAngle.ts` `itemRestPose`.
  - `Names`: our `de` / `es` / `pt` names (those that differ from English). `itemBaseName` shows them in
    that language after the pack's own fixes (`i18n/itemNames.ts`) and before `item_<lang>.bmd`, which
    names a renamed item by its Season 6 name and has none for a new one.
- Other players' wings need no table: at 106.3 the server writes the wing slot as group and number
  (S `RemoteView/AppearanceSerializerExtended.cs`), read by `deserializeAppearanceExtended`.

## Not ported
- The bone glow's sparkle particle (`CreateParticle(BITMAP_SHINY, ..., 5)`), and the glow on the
  ground and in the bag (only worn and carried).
- The Hero Cape's wing shadow while worn as cloth (`CastsWingShadow` / `WearsHeroCapeCloth`).
- The jewels' tinted chrome (`ReforgeRenderStyles.cpp`, Jewel of Skill aqua, Jewel of Luck gold) and
  our inventory / ground transforms (`inventory`, `ground` in the model JSON), but for the `OWN_POSES` items.
- The model JSON's `glow.meshes` (which meshes take the level shine: the Imperial Claw 0-2, Book 0-2, Shield 0, 1, 4)
  and `renderStyle: textured`: the level shine goes over the whole model.

## Depends on / used by
- uses: `@/controllers/items`, `versions/shared/items/all.ts`
- used by: `../index.ts`

## Change it
- our client's tables changed: `bun tools/reforgeItems.ts [<client Data folder>]`.
- a new model: convert it first, `MU_DATA=<client Data> GLB_OUTPUT=public/game-assets-reforge bun tools/bmdToGlb.ts Item/<file>.bmd`,
  then regenerate `../data/assets.ts` (the command at its top).
- a new cloth cape: add its model to `CLOTH_CAPES` in the tool and copy the hanging mesh's texture into
  `Data-reforge/Item/` (`.tga` as `.OZT`), then regenerate `../data/inventory.ts`.
- a new item: add its `group/number` to `NEW_ITEMS` in the tool, after checking the server defines it.

## Tests
- `items.test.ts`: the overlay, the wings (link, glow, fast), the claw pair, the launchers (ammo, range,
  reload), the weapon glow, the localized names.
- `capeCloth.test.ts`: the Hero Cape as a Dark Lord's and Rage Fighter's cloth, its rebuild, the shop capes.
- `tools/reforgeItems.test.ts`: the column mapping, the glow bones, the extras, the names, the file text.
