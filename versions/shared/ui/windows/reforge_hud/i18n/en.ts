/** English text of the `reforge_hud` window. See src/i18n/readme.md. */

const en = {
  'reforgeHud.ok': 'OK',
  'reforgeHud.cancel': 'Cancel',
  'reforgeHud.guest.title': 'Guest Access',
  'reforgeHud.guest.tabSettings': 'Settings',
  'reforgeHud.guest.tabSessions': 'Sessions',
  'reforgeHud.guest.restrictions': 'Account restrictions:',
  'reforgeHud.guest.perm.chat': 'Chat',
  'reforgeHud.guest.perm.trade': 'Trade',
  'reforgeHud.guest.perm.sell': 'Sell',
  'reforgeHud.guest.perm.buy': 'Buy',
  'reforgeHud.guest.perm.craft': 'Craft',
  'reforgeHud.guest.perm.xshop': 'X-Shop',
  'reforgeHud.guest.perm.vault': 'Vault',
  'reforgeHud.guest.perm.jewelBank': 'Jewel bank',
  'reforgeHud.guest.perm.guild': 'Guild',
  'reforgeHud.guest.perm.friends': 'Friends',
  'reforgeHud.guest.perm.useJewels': 'Use jewels',
  'reforgeHud.guest.duration': 'Duration',
  'reforgeHud.guest.minusOneHour': '-1 hour',
  'reforgeHud.guest.plusOneHour': '+1 hour',
  'reforgeHud.guest.generateHeader': 'Generate password:',
  'reforgeHud.guest.sessionName': 'Session name',
  'reforgeHud.guest.password': 'Password',
  'reforgeHud.guest.generate': 'Generate',
  'reforgeHud.guest.copy': 'Copy',
  'reforgeHud.guest.notGenerated': '- not generated -',
  'reforgeHud.guest.hint': 'Share your login name and this password with a trusted friend.',
  'reforgeHud.guest.refused': 'The server refused the new session.',
  'reforgeHud.guest.copied': 'Copied to the clipboard.',
  'reforgeHud.guest.noSessions': 'No active sessions.',
  'reforgeHud.guest.copyPasswordTip': 'Copy the password',
  'reforgeHud.guest.deleteSessionTip': 'Delete this session',
  'reforgeHud.guest.notStored': '- not stored -',
  'reforgeHud.guest.expired': 'expired',
  'reforgeHud.guest.revokeDisconnects': 'A guest playing on it is disconnected.',
  'reforgeHud.guest.ownerOnly': 'Guest Access is managed by the account owner.',
  'reforgeHud.offExp': 'OFF EXP',
  'reforgeHud.offExpHint': 'Leave the game and let the character keep hunting with these settings (OFF EXP).',
  'reforgeHud.offStore': 'OFF',
  'reforgeHud.offStoreHint': 'Offline store: your store keeps selling while you are logged out',
  'reforgeHud.offStoreConfirmTitle': 'Leave the store open and log out?',
  'reforgeHud.offStoreConfirm1': 'Your character keeps selling while you are offline.',
  'reforgeHud.offStoreConfirm2': 'Log in again to take it back.',
  'reforgeHud.guest.hours': '{hours}h',
  'reforgeHud.guest.limitReached': 'All {max} guest sessions are in use. Delete one first.',
  'reforgeHud.guest.sessionCount': '{count} / {max} sessions',
  'reforgeHud.guest.revokeQuestion': 'Delete the session "{name}"?',
  'reforgeHud.guest.colName': 'Name',
  'reforgeHud.guest.colTimeLeft': 'Time left',
  'reforgeHud.ping': 'Ping: {ms} ms',
  'reforgeHud.pingMeasuring': 'Ping: ...',
  'reforgeHud.pingNoAnswer': 'Ping: no answer',
};

export default en;

declare module '@/i18n' {
  interface TextOwners {
    'versions/shared/ui/windows/reforge_hud': typeof en;
  }
}
