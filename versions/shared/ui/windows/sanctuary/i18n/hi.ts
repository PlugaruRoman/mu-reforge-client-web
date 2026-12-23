/** Hindi text of the `sanctuary` window. */

import type en from './en';

export default {
  'sanctuary.title': 'अभयारण्य रक्षक',
  'sanctuary.about': 'बिना PvP के शिकार क्षेत्र: 80% अनुभव, ज़ेन और आइटम।',
  'sanctuary.timeLeft': 'बचा समय: {time}',
  'sanctuary.timeLeftTickets': 'बचा समय: {time} (टिकट: {tickets})',
  'sanctuary.daily': 'दैनिक समय: {time} ({normal}, VIP के साथ {vip})। 00:00 UTC पर फिर शुरू होता है।',
  'sanctuary.icarus': 'Icarus अभयारण्य',
  'sanctuary.karutan': 'Karutan अभयारण्य',
  'sanctuary.zone': 'अभयारण्य {n}',
  'sanctuary.level': 'लेवल {level}+',
  'sanctuary.enter': 'प्रवेश',
  'sanctuary.levelRequired': 'इस अभयारण्य के लिए लेवल {level} चाहिए।',
  'sanctuary.hud': 'अभयारण्य: {time}',
} satisfies Partial<Record<keyof typeof en, string>>;
