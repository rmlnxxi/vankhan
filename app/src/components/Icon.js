import { SvgXml } from 'react-native-svg';
import WEB from '../data/web-icons.json';
import { C } from '../theme';

// Bộ icon của web + vài icon riêng cho app, cùng nét vẽ (stroke 1.8, bo tròn)
const APP = {
  heart: '<path d="M12 20s-7-4.4-7-10a4 4 0 017-2.6A4 4 0 0119 10c0 5.6-7 10-7 10z"/>',
  bell: '<path d="M6 16V11a6 6 0 0112 0v5l1.5 2h-15z"/><path d="M10 20.5a2 2 0 004 0"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  trash: '<path d="M4 7h16M9 7V4.5h6V7M6.5 7l1 13h9l1-13"/>',
  close: '<path d="M6 6l12 12M18 6L6 18"/>',
  left: '<path d="M15 6l-6 6 6 6"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5.5M12 7.8v.1"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
};

export default function Icon({ name, size = 22, color = C.brand, fill = 'none', strokeWidth = 1.8 }) {
  const body = WEB[name] || APP[name];
  if (!body) return null;
  const xml =
    '<svg viewBox="0 0 24 24" fill="' + fill + '" stroke="' + color + '" stroke-width="' + strokeWidth +
    '" stroke-linecap="round" stroke-linejoin="round">' + body + '</svg>';
  return <SvgXml xml={xml} width={size} height={size} />;
}
