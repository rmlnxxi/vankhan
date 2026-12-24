// Thành phần giao diện dùng chung
import { Image, Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { C, F, PAD, R } from '../theme';
import { parseInline } from '../lib/text';
import { SHOP_NOTE, shopItem, webPathToRoute } from '../lib/content';
import IMAGES from '../data/images';
import Icon from './Icon';

export function Screen({ children, scrollRef, contentStyle }) {
  return (
    <ScrollView
      ref={scrollRef}
      style={{ flex: 1, backgroundColor: C.bg }}
      contentContainerStyle={[{ padding: PAD, paddingBottom: 40 }, contentStyle]}
      keyboardShouldPersistTaps="handled"
    >
      {children}
    </ScrollView>
  );
}

export const H1 = ({ children, style }) => <Text style={[s.h1, style]} accessibilityRole="header">{children}</Text>;
export const H2 = ({ children, style }) => <Text style={[s.h2, style]} accessibilityRole="header">{children}</Text>;
export const H3 = ({ children, style }) => <Text style={[s.h3, style]}>{children}</Text>;
export const P = ({ children, style, ...rest }) => <Text style={[s.p, style]} {...rest}>{children}</Text>;
export const Muted = ({ children, style }) => <Text style={[s.muted, style]}>{children}</Text>;

export function Card({ children, style }) {
  return <View style={[s.card, style]}>{children}</View>;
}

export function Chip({ label, onPress, active }) {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [s.chip, active && s.chipOn, pressed && { opacity: 0.7 }]} hitSlop={6}>
      <Text style={[s.chipT, active && { color: '#fff' }]}>{label}</Text>
    </Pressable>
  );
}

export function Button({ label, onPress, icon, kind = 'primary', style }) {
  const primary = kind === 'primary';
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => [s.btn, primary ? s.btnP : s.btnS, pressed && { opacity: 0.8 }, style]}
    >
      {icon ? <Icon name={icon} size={20} color={primary ? '#fff' : C.brand} /> : null}
      <Text style={[s.btnT, { color: primary ? '#fff' : C.brand }]}>{label}</Text>
    </Pressable>
  );
}

// Một dòng trong danh sách (giống danh sách bài của web: mỗi dòng một bài, không dạng thẻ)
export function Row({ title, sub, icon, href, onPress, right, last }) {
  const router = useRouter();
  return (
    <Pressable
      onPress={onPress || (() => router.push(href))}
      accessibilityRole="link"
      style={({ pressed }) => [s.row, !last && s.rowLine, pressed && { backgroundColor: C.goldTint }]}
    >
      {icon ? (
        <View style={s.rowIc}>
          <Icon name={icon} size={20} color={C.brand2} />
        </View>
      ) : null}
      <View style={{ flex: 1 }}>
        <Text style={s.rowT}>{title}</Text>
        {sub ? <Text style={s.rowS} numberOfLines={2}>{sub}</Text> : null}
      </View>
      {right || <Icon name="right" size={18} color={C.muted} />}
    </Pressable>
  );
}

export function List({ children, style }) {
  return <View style={[s.list, style]}>{children}</View>;
}

// Chữ có link nội bộ "[chữ](/duong-dan/)"; {mua:id} hiện thành nút mua ngay dưới
export function Rich({ text, style, buys = true }) {
  const router = useRouter();
  const { parts, buys: ids } = parseInline(text);
  return (
    <View>
      <Text style={[s.p, style]}>
        {parts.map((x, i) =>
          x.t === 'link' ? (
            <Text
              key={i}
              style={s.link}
              accessibilityRole="link"
              onPress={() => {
                const r = webPathToRoute(x.href);
                if (r) router.push(r);
              }}
            >
              {x.s}
            </Text>
          ) : (
            x.s
          ),
        )}
      </Text>
      {buys ? ids.map((id) => <BuyLink key={id} id={id} />) : null}
    </View>
  );
}

// Chỉ mở link https (nội dung có thể tải về qua mạng, không mở các kiểu link lạ)
export const openExternal = (url) => {
  if (typeof url === 'string' && /^https:\/\//i.test(url)) Linking.openURL(url).catch(() => {});
};

// Link mua tham khảo (affiliate Shopee): mở ngoài app để app Shopee nhận đúng link
export function BuyLink({ id }) {
  const x = shopItem(id);
  if (!x) return null;
  return (
    <Pressable
      onPress={() => openExternal(x.url)}
      accessibilityRole="link"
      style={({ pressed }) => [s.buy, pressed && { opacity: 0.75 }]}
    >
      <Icon name="bag" size={16} color={C.buy} />
      <Text style={s.buyT}>Tham khảo {x.name.charAt(0).toLowerCase() + x.name.slice(1)} trên Shopee</Text>
    </Pressable>
  );
}

export const BuyNote = () => <Text style={s.buyNote}>{SHOP_NOTE}</Text>;

export function Bullets({ items, check }) {
  return (
    <View style={{ marginVertical: 4 }}>
      {items.map((t, i) => (
        <View key={i} style={s.li}>
          {check ? (
            <View style={s.box} />
          ) : (
            <Text style={s.dot}>•</Text>
          )}
          <View style={{ flex: 1 }}>
            <Rich text={t} />
          </View>
        </View>
      ))}
    </View>
  );
}

// Khối nội dung của bài phụ / hỏi đáp: p, h2, ul, tip
export function Blocks({ blocks }) {
  return blocks.map((b, i) =>
    b.h2 ? (
      <H2 key={i}>{b.h2}</H2>
    ) : b.p ? (
      <Rich key={i} text={b.p} style={{ marginBottom: 12 }} />
    ) : b.ul ? (
      <Bullets key={i} items={b.ul} />
    ) : b.tip ? (
      <View key={i} style={s.tip}>
        <Rich text={'Lưu ý: ' + b.tip} />
      </View>
    ) : null,
  );
}

// Ảnh đóng gói sẵn; bài mới tải qua mạng chưa có ảnh trong app thì lấy ảnh trên web
function imageSource(item) {
  const im = item && item.image;
  if (!im) return null;
  const base = im.base || item.slug;
  return IMAGES[base] || { uri: 'https://vankhan.org/images/' + base + '-800.webp' };
}

// Ảnh thật từ Wikimedia Commons, luôn ghi nguồn dưới ảnh
export function Figure({ item }) {
  const im = item && item.image;
  const src = imageSource(item);
  if (!src) return null;
  return (
    <View style={s.fig}>
      <Image source={src} resizeMode="cover" style={{ width: '100%', aspectRatio: 4 / 3, maxHeight: 300, borderRadius: R }} accessibilityLabel={im.alt} />
      <Text style={s.cap}>
        {im.caption}{' '}
        <Text style={s.credit} onPress={() => openExternal(im.page)}>
          Ảnh: {im.author} / Wikimedia Commons ({im.license})
        </Text>
      </Text>
    </View>
  );
}

export function Thumb({ item, size = 56 }) {
  const src = imageSource(item);
  if (!src) return null;
  return <Image source={src} style={{ width: size, height: size, borderRadius: 8 }} />;
}

export const s = StyleSheet.create({
  h1: { fontFamily: F.serifBold, fontSize: 25, lineHeight: 34, color: C.brandDark, marginBottom: 8 },
  h2: { fontFamily: F.serifBold, fontSize: 19, lineHeight: 27, color: C.brandDark, marginTop: 18, marginBottom: 8 },
  h3: { fontFamily: F.serifBold, fontSize: 16, lineHeight: 23, color: C.brandDark, marginTop: 12, marginBottom: 4 },
  p: { fontSize: 16, lineHeight: 25, color: C.text },
  muted: { fontSize: 14, lineHeight: 20, color: C.muted },
  link: { color: C.brand, textDecorationLine: 'underline', fontWeight: '600' },
  card: { backgroundColor: C.surface, borderRadius: R, borderWidth: 1, borderColor: C.line, padding: 14, marginBottom: 14 },
  chip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 999, borderWidth: 1, borderColor: C.line, backgroundColor: C.surface, minHeight: 36, justifyContent: 'center' },
  chipOn: { backgroundColor: C.brand, borderColor: C.brand },
  chipT: { color: C.brand, fontSize: 14, fontWeight: '600' },
  btn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, minHeight: 48, paddingHorizontal: 18, borderRadius: R },
  btnP: { backgroundColor: C.brand },
  btnS: { backgroundColor: C.surface, borderWidth: 1, borderColor: C.line },
  btnT: { fontSize: 16, fontWeight: '700' },
  list: { backgroundColor: C.surface, borderRadius: R, borderWidth: 1, borderColor: C.line, overflow: 'hidden', marginBottom: 14 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 14, paddingVertical: 12, minHeight: 56 },
  rowLine: { borderBottomWidth: 1, borderBottomColor: C.lineSoft },
  rowIc: { width: 36, height: 36, borderRadius: 18, backgroundColor: C.goldTint, alignItems: 'center', justifyContent: 'center' },
  rowT: { fontSize: 16, lineHeight: 22, color: C.text, fontWeight: '600' },
  rowS: { fontSize: 13.5, lineHeight: 19, color: C.muted, marginTop: 2 },
  buy: { flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start', marginTop: 6, marginBottom: 4, paddingHorizontal: 12, paddingVertical: 7, borderRadius: 999, borderWidth: 1, borderColor: '#F0C9AE', backgroundColor: C.buyBg, minHeight: 36 },
  buyT: { color: '#B4501F', fontSize: 14, fontWeight: '600', flexShrink: 1 },
  buyNote: { fontSize: 12.5, lineHeight: 18, color: C.muted, marginTop: 16, fontStyle: 'italic' },
  li: { flexDirection: 'row', gap: 8, marginBottom: 6 },
  dot: { fontSize: 16, lineHeight: 25, color: C.gold, width: 12 },
  box: { width: 16, height: 16, borderRadius: 4, borderWidth: 1.5, borderColor: C.gold, marginTop: 5 },
  tip: { backgroundColor: C.goldTint, borderLeftWidth: 4, borderLeftColor: C.gold, padding: 12, borderRadius: 6, marginVertical: 10 },
  fig: { marginVertical: 12 },
  cap: { fontSize: 13, lineHeight: 19, color: C.muted, marginTop: 6 },
  credit: { fontSize: 12, color: C.muted, textDecorationLine: 'underline' },
});
