# sanctuary

Mu Reforge only. Our server's sanctuaries: hunting grounds without PvP, full copies of Icarus (server map
102, `WD_102ICARUS_SANCTUARY`) and Karutan 2 (103, `WD_103KARUTAN_SANCTUARY`) at 80 % of the experience,
zen and items. Entered only through the Sanctuary Keeper in Noria (NPC 778, 166/98). Each sanctuary has its
own pass of one UTC day: a Sanctuary Ticket (14/181) of its level, +1 the Icarus Sanctuary, +2 the Karutan
Sanctuary, which the Keeper uses at the first entrance of the day. A pass gives that sanctuary the account's
daily time (6 h, 9 h with VIP) until 00:00 UTC. Tickets come from the X-shop or the Chaos Machine (mix 120:
Sanctuary Scrap 14/182 + Keeper's Key 14/183 of the same level + a Jewel of Chaos, 75 %, 1,000,000 zen;
`reforge_mix`). Port of our C++ client's sanctuary window and HUD.

## Public API
- `Sanctuary`: the last window (`window`, a snapshot: the time in it stands still) and the time left inside
  (`timeLeft`, at `timeLeftAtMs`, on the shared clock).
- `secondsLeft`, `hoursMinutes`, `wholeHours`, `hudUrgency`, `isSanctuaryMap`, `STALE_TIME_MS`.
- `ticketLevelOf(map)` (the ticket level a zone takes) and `zoneState(zone)` (`open`, `ticket`, `usedUp`,
  `needTicket`: what a zone's row says).
- `enterSanctuary(map)` (C1 E3 21), `closeSanctuary()`, `SANCTUARY_WINDOW`, `ICARUS_SANCTUARY_MAP`,
  `KARUTAN_SANCTUARY_MAP`.

## How it works
- Talking to the Sanctuary Keeper is an ordinary talk; the server answers with E3 20 and the window opens.
  Each zone row carries its own flags (can enter, today's pass used, a ticket of the zone in the bag) and
  time left. Refusals (level, no ticket, no time left) come back as blue messages.
- Inside, E3 22 comes about every 10 s and after a ticket is used; the HUD counts down between pushes,
  only on the map the push named, and hides after 30 s of silence.
- The window closes on a walk: the server refuses an entry away from the Keeper.
- The ticket itself is a plain right-click consume (`inventory/itemUse.ts`), drawn at +13
  (`item_fx/itemDrawLevel.ts`); the Keeper's Key at +9. Their tooltips are in `controllers/interface/itemTooltip.ts`.

## Packets
- `SanctuaryWindow` (C1 E3 20) and `SanctuaryTimeLeft` (C1 E3 22), `versions/reforge/packets/eventPackets.ts`:
  S `RemoteView/Sanctuary/SanctuaryViewPlugIn.cs`.
- out: E3 21 (S `MessageHandler/DeepDungeon/SanctuaryEnterHandlerPlugIn.cs`), hand-built.

## Depends on / used by
- uses: `session`, `controllers/interface` (`MuWindows`), `controllers/net/serverTime`.
- used by: `versions/shared/ui/windows/sanctuary`.

## Tests
- `net.test.ts`: E3 20 (the flags, a short declared length), the zone states, E3 22, the E3 21 bytes, the formatting.
