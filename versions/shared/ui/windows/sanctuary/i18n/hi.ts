/** Hindi text of the `sanctuary` window. */

import type en from './en';

export default {
  'sanctuary.title': 'अभयारण्य रक्षक',
  'sanctuary.about': 'बिना PvP के शिकार क्षेत्र: 85% अनुभव, ज़ेन और आइटम।',
  'sanctuary.daily': 'हर अभयारण्य का अपना टिकट है: दिन के लिए {time} ({normal}, VIP के साथ {vip}), 00:00 UTC तक।',
  'sanctuary.ticket': 'टिकट +{n}',
  'sanctuary.open': 'आज खुला: {time} बाकी',
  'sanctuary.ticketInBag': 'बैग में टिकट +{n}: प्रवेश पर इस्तेमाल होगा',
  'sanctuary.usedUp': 'आज का समय खत्म, 00:00 UTC के बाद फिर से',
  'sanctuary.needTicket': 'टिकट +{n} चाहिए: X-shop या Chaos Machine',
  'sanctuary.icarus': 'Icarus अभयारण्य',
  'sanctuary.karutan': 'Karutan अभयारण्य',
  'sanctuary.zone': 'अभयारण्य {n}',
  'sanctuary.level': 'लेवल {level}+',
  'sanctuary.enter': 'प्रवेश',
  'sanctuary.levelRequired': 'इस अभयारण्य के लिए लेवल {level} चाहिए।',
  'sanctuary.hud': 'अभयारण्य: {time}',
} satisfies Partial<Record<keyof typeof en, string>>;
