# event_portal

Mu Reforge only. The Crimson Portal at the south tip of Tarkan's island shines while it lets players through to
Vharzul, and always on the isle itself. Port of our C++ client's `Render/Effects/Reforge/EventPortal.cpp`.

## Public API
None: `net.ts` tells `controllers/fx/eventPortal.ts`, which draws it.

## Packets
- `ShowEventPortal` (C1 CC 04, `versions/reforge/packets/debuffs.ts`): `[portal][open]`, sent when it opens or
  closes and to a player who enters Tarkan.
