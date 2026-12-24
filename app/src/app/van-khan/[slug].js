import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Stack, useLocalSearchParams } from 'expo-router';
import { BuyLink, BuyNote, Bullets, Card, Chip, Figure, H1, H2, H3, List, Muted, P, Row, Screen } from '../../components/UI';
import FavButton from '../../components/FavButton';
import Icon from '../../components/Icon';
import { category, hrefOf, prayer, relatedArticles, relatedPrayers, shopItem } from '../../lib/content';
import { LC, countdown, nextOccurrence, todayJd, vnDate } from '../../lib/dates';
import { useStore } from '../../lib/store';
import { C, F, PRAYER_SIZES, R } from '../../theme';

// Báo trước như web: mùng 1, Rằm trước 1 ngày; dịp khác trước 7 ngày
function season(p, jd) {
  const rule = p.dateRule;
  const next = nextOccurrence(rule, jd);
  if (next === null) return { next: null };
  const s = LC.jdToDate(next);
  const l = LC.solar2lunar(s.d, s.m, s.y);
  const lead = rule.type === 'monthly' ? 1 : 7;
  const name = rule.type === 'monthly' ? (rule.day === 15 ? 'Rằm ' : 'Mùng 1 ') + LC.lunarMonthName(l.month, l.leap) : rule.label;
  return { next, s, l, diff: next - jd, active: next - jd <= lead, name, wd: LC.WEEKDAYS[LC.weekday(next)] };
}

// Giờ hoàng đạo, hướng Hỷ thần/Tài thần mùng 1–3 Tết sắp tới (bài xuất hành), giống bảng trên web
function XuatHanh({ jd }) {
  const today = LC.jdToDate(jd);
  let ly = LC.solar2lunar(today.d, today.m, today.y).year;
  let t = LC.lunar2solar(1, 1, ly, 0);
  if (LC.jdFromDate(t.d, t.m, t.y) + 2 < jd) {
    ly += 1;
    t = LC.lunar2solar(1, 1, ly, 0);
  }
  const jd0 = LC.jdFromDate(t.d, t.m, t.y);
  return (
    <>
      <H2>{'Giờ và hướng xuất hành Tết ' + LC.canChiYear(ly) + ' ' + ly}</H2>
      <Card>
        {[0, 1, 2].map((i) => {
          const d = jd0 + i;
          const s = LC.jdToDate(d);
          const star = LC.dayStar(d, 1);
          const dir = LC.directions(d);
          return (
            <View key={i} style={[st.fact, i < 2 && st.factLine]}>
              <Text style={st.xhDay}>{'Mùng ' + (i + 1) + ' · ' + LC.WEEKDAYS[LC.weekday(d)] + ', ' + vnDate(s)}</Text>
              <Muted style={{ fontSize: 13 }}>
                {'Ngày ' + LC.canChiDay(d) + ', ' + (star.good ? 'hoàng đạo' : 'hắc đạo') + ' (' + star.name + ') · Xung tuổi ' + LC.clash(d)}
              </Muted>
              <Text style={[st.factK, { marginTop: 8 }]}>Giờ hoàng đạo</Text>
              <Text style={st.factV}>{LC.hours(d).good.map((k) => LC.CHI[k] + ' (' + LC.hourRange(k) + ')').join(', ')}</Text>
              <Text style={[st.factK, { marginTop: 8 }]}>Hướng tốt</Text>
              <Text style={st.factV}>{'Hỷ thần: ' + dir.hyThan + '\nTài thần: ' + dir.taiThan}</Text>
            </View>
          );
        })}
      </Card>
      <Muted style={{ fontSize: 13, marginTop: 6 }}>Tính theo lịch âm Việt Nam và cách tính truyền thống, chỉ để tham khảo.</Muted>
    </>
  );
}

// Sao chiếu mệnh theo năm sinh (bài cúng sao giải hạn), cùng cách tính và dữ liệu với bảng trên web
const SAO_TAG = (g) => (g > 0 ? 'tốt' : g < 0 ? 'xấu' : 'trung bình');
function SaoHan({ jd }) {
  const t = LC.jdToDate(jd);
  const l = LC.solar2lunar(t.d, t.m, t.y);
  const Y = l.year + (l.month >= 11 ? 1 : 0);
  const [b, setB] = useState(Y - 35);
  const [female, setFemale] = useState(false);
  const sao = LC.saoChieuMenh(b, Y, female);
  const step = (d) => setB((x) => Math.max(Y - 89, Math.min(Y - 10, x + d)));
  const years = (x, f) => {
    const out = [];
    for (let y = Y - 89; y <= Y - 10; y++) if (LC.saoChieuMenh(y, Y, f) === x) out.push(y);
    return out.join(', ');
  };
  const order = LC.SAO.slice().sort((a, c) => c.good - a.good);
  return (
    <>
      <H2>{'Sao chiếu mệnh năm ' + LC.canChiYear(Y) + ' ' + Y}</H2>
      <Muted style={{ fontSize: 13, marginBottom: 8 }}>
        {'Tính theo tuổi mụ (năm ' + Y + ' trừ năm sinh âm lịch, cộng 1). Sinh tháng 1, 2 dương lịch mà trước Tết thì lấy năm trước.'}
      </Muted>
      <View style={st.season}>
        <Text style={st.factK}>Năm sinh âm lịch</Text>
        <View style={st.saoPick}>
          <Pressable onPress={() => step(-1)} style={st.fs} accessibilityLabel="Năm sinh trước"><Text style={st.fsT}>−</Text></Pressable>
          <Text style={st.saoYear}>{b + ' · ' + LC.canChiYear(b)}</Text>
          <Pressable onPress={() => step(1)} style={st.fs} accessibilityLabel="Năm sinh sau"><Text style={st.fsT}>+</Text></Pressable>
        </View>
        <View style={{ flexDirection: 'row', gap: 8, marginBottom: 10 }}>
          <Chip label="Nam" active={!female} onPress={() => setFemale(false)} />
          <Chip label="Nữ" active={female} onPress={() => setFemale(true)} />
        </View>
        <Text style={st.factV}>
          {(female ? 'Nữ' : 'Nam') + ' sinh năm ' + b + ' (' + (Y - b + 1) + ' tuổi mụ) gặp sao '}
          <Text style={{ fontWeight: '700', color: C.brandDark }}>{sao.name}</Text>
          {' (' + SAO_TAG(sao.good) + '). Cúng ngày ' + sao.day + ' âm lịch hằng tháng, thắp ' + sao.lamps + ' ngọn đèn, khấn quay về hướng ' + sao.dir + '. Bài vị giấy ' + sao.color + ': “' + sao.tablet + '”.'}
        </Text>
      </View>
      <Card style={{ marginTop: 12 }}>
        {order.map((x, i) => (
          <View key={x.name} style={[st.fact, i < order.length - 1 && st.factLine]}>
            <Text style={st.xhDay}>{x.name + ' · ' + SAO_TAG(x.good)}</Text>
            <Muted style={{ fontSize: 13 }}>{'Ngày ' + x.day + ' âm lịch · ' + x.lamps + ' ngọn đèn · hướng ' + x.dir + ' · bài vị ' + x.color}</Muted>
            <Text style={[st.factK, { marginTop: 6 }]}>Nam sinh năm</Text>
            <Text style={st.factV}>{years(x, false)}</Text>
            <Text style={[st.factK, { marginTop: 6 }]}>Nữ sinh năm</Text>
            <Text style={st.factV}>{years(x, true)}</Text>
          </View>
        ))}
      </Card>
      <Muted style={{ fontSize: 13, marginTop: 6 }}>Theo sách văn khấn dân gian; các nguồn có chỗ ghi khác nhau, chỉ để tham khảo.</Muted>
    </>
  );
}

function FontSize() {
  const { state, update } = useStore();
  const step = state.fontStep;
  const set = (d) => update((x) => ({ ...x, fontStep: Math.max(0, Math.min(PRAYER_SIZES.length - 1, x.fontStep + d)) }));
  return (
    <View style={{ flexDirection: 'row', gap: 6 }}>
      <Pressable onPress={() => set(-1)} disabled={step === 0} style={[st.fs, step === 0 && { opacity: 0.4 }]} accessibilityLabel="Giảm cỡ chữ">
        <Text style={st.fsT}>A−</Text>
      </Pressable>
      <Pressable onPress={() => set(1)} disabled={step === PRAYER_SIZES.length - 1} style={[st.fs, step === PRAYER_SIZES.length - 1 && { opacity: 0.4 }]} accessibilityLabel="Tăng cỡ chữ">
        <Text style={[st.fsT, { fontSize: 18 }]}>A+</Text>
      </Pressable>
    </View>
  );
}

export default function PrayerScreen() {
  const { slug, v } = useLocalSearchParams();
  const p = prayer(slug);
  const { state } = useStore();
  const initial = p ? Math.max(0, p.variants.findIndex((x) => x.id === v)) : 0;
  const [vi, setVi] = useState(initial);
  const se = useMemo(() => (p && p.dateRule ? season(p, todayJd()) : null), [p]);

  if (!p) return <Screen><P>Không tìm thấy bài khấn.</P></Screen>;
  const cat = category(p.category);
  const multi = p.variants.length > 1;
  const variant = p.variants[vi];
  const size = PRAYER_SIZES[state.fontStep];
  const arts = relatedArticles([p.slug].concat(p.related || []), [], 6);
  const buys = (p.buy || []).filter(shopItem);
  const usesBuy = buys.length > 0 || (p.prep || []).some((t) => t.includes('{mua:'));
  const facts = [['Thời điểm', p.occasion], ['Giờ cúng', p.time]]
    .concat(p.offerings ? [['Lễ vật', p.offerings]] : [])
    .concat(se && se.next ? [['Lần tới', se.name + ': ' + se.wd + ', ' + vnDate(se.s)]] : []);

  return (
    <>
      <Stack.Screen options={{ title: cat ? cat.short : 'Văn khấn', headerRight: () => <FavButton href={hrefOf(p)} /> }} />
      <Screen>
        <H1>{p.title}</H1>
        <P style={{ color: C.muted }}>{p.intro}</P>

        {se && se.active ? (
          <View style={st.season}>
            <Text style={st.kicker}>SẮP ĐẾN · {countdown(se.diff).toUpperCase()}</Text>
            <Text style={st.seasonH}>
              {se.name}: {se.wd}, {vnDate(se.s)}
            </Text>
            {p.dateRule.type !== 'solar' ? (
              <Muted>
                Âm lịch: ngày {se.l.day} {LC.lunarMonthName(se.l.month, se.l.leap)} năm {LC.canChiYear(se.l.year)}
              </Muted>
            ) : null}
            {p.prep ? (
              <>
                <H3>Cần chuẩn bị</H3>
                <Bullets items={p.prep} check />
              </>
            ) : null}
          </View>
        ) : null}

        <Figure item={p} />
        {p.meaning ? (
          <>
            <H2>{p.meaningTitle}</H2>
            {p.meaning.map((t, i) => (
              <P key={i} style={{ marginBottom: 10 }}>{t}</P>
            ))}
          </>
        ) : null}

        <Card style={{ marginTop: 6 }}>
          {facts.map(([k, val], i) => (
            <View key={k} style={[st.fact, i < facts.length - 1 && st.factLine]}>
              <Text style={st.factK}>{k}</Text>
              <Text style={st.factV}>{val}</Text>
            </View>
          ))}
        </Card>

        {p.xuatHanh ? <XuatHanh jd={todayJd()} /> : null}
        {p.saoHan ? <SaoHan jd={todayJd()} /> : null}

        {buys.length ? (
          <View style={st.buyRow}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Icon name="bag" size={18} color={C.buy} />
              <Text style={st.buyH}>Đồ lễ, đồ thờ tham khảo</Text>
            </View>
            <Muted style={{ fontSize: 13 }}>Xem mẫu và giá trên Shopee</Muted>
            {buys.map((id) => (
              <BuyLink key={id} id={id} />
            ))}
          </View>
        ) : null}

        {p.regional ? (
          <View style={st.region}>
            <Icon name="map" size={20} color={C.goldDark} />
            <Text style={[st.regionT, { flex: 1 }]}>
              <Text style={{ fontWeight: '700' }}>Phong tục mỗi nơi một khác. </Text>
              {p.regional} Dưới đây là bài khấn phổ biến, đầy đủ và được nhiều người sử dụng nhất; bạn có thể điều chỉnh lời khấn cho hợp với phong tục gia đình, địa phương mình.
            </Text>
          </View>
        ) : null}

        <View>
          {multi ? (
            <View style={st.seg}>
              {p.variants.map((x, i) => (
                <Chip key={x.id} label={x.label} active={i === vi} onPress={() => setVi(i)} />
              ))}
            </View>
          ) : null}
          <View style={st.vHead}>
            <Text style={[st.vTitle, { flex: 1 }]}>{multi ? variant.title : 'Nội dung bài văn khấn'}</Text>
            <FontSize />
          </View>
          {variant.note ? <Text style={st.vNote}>{variant.note}</Text> : null}
          <View style={st.prayer}>
            {variant.text.map((t, i) => (
              <Text
                key={i}
                selectable
                style={[st.pt, { fontSize: size, lineHeight: Math.round(size * 1.65) }, /^Nam mô/.test(t) && { textAlign: 'center', color: C.brand }]}
              >
                {t}
              </Text>
            ))}
          </View>
        </View>

        {p.sources && p.sources.length ? (
          <Muted style={{ marginTop: 8 }}>Nguồn tham khảo: {p.sources.map((x) => x.name).join('; ')}</Muted>
        ) : null}

        {arts.length ? (
          <>
            <H2>Bài viết liên quan</H2>
            <List>
              {arts.map((a, i) => (
                <Row key={hrefOf(a)} icon={a.kind === 'guide' ? 'help' : a.slug === 'kieng-ky' ? 'alert' : 'tray'} title={a.title} href={hrefOf(a)} last={i === arts.length - 1} />
              ))}
            </List>
          </>
        ) : null}

        {p.faq && p.faq.length ? (
          <>
            <H2>Câu hỏi thường gặp</H2>
            {p.faq.map((f, i) => (
              <View key={i}>
                <H3>{f.q}</H3>
                <P>{f.a}</P>
              </View>
            ))}
          </>
        ) : null}

        <H2>Bài văn khấn liên quan</H2>
        <List>
          {relatedPrayers(p).map((r, i, arr) => (
            <Row key={r.slug} icon={(category(r.category) || {}).icon} title={r.title} sub={r.occasion} href={hrefOf(r)} last={i === arr.length - 1} />
          ))}
        </List>
        {usesBuy ? <BuyNote /> : null}
      </Screen>
    </>
  );
}

const st = StyleSheet.create({
  season: { backgroundColor: C.goldTint, borderWidth: 1, borderColor: C.gold, borderRadius: R, padding: 14, marginTop: 12 },
  kicker: { fontSize: 12, fontWeight: '800', letterSpacing: 0.6, color: C.red },
  seasonH: { fontFamily: F.serifBold, fontSize: 17, lineHeight: 24, color: C.brandDark, marginVertical: 2 },
  fact: { paddingVertical: 8 },
  factLine: { borderBottomWidth: 1, borderBottomColor: C.lineSoft },
  factK: { fontSize: 13, fontWeight: '700', color: C.goldDark, textTransform: 'uppercase', letterSpacing: 0.4 },
  factV: { fontSize: 15.5, lineHeight: 23, color: C.text, marginTop: 2 },
  saoPick: { flexDirection: 'row', alignItems: 'center', gap: 10, marginVertical: 8 },
  saoYear: { flex: 1, textAlign: 'center', fontFamily: F.serifBold, fontSize: 17, color: C.brandDark },
  xhDay: { fontFamily: F.serifBold, fontSize: 16, color: C.brandDark },
  buyRow: { backgroundColor: C.buyBg, borderLeftWidth: 4, borderLeftColor: C.buy, borderRadius: 8, padding: 12, marginBottom: 14 },
  buyH: { fontFamily: F.serifBold, fontSize: 16, color: C.brandDark },
  region: { flexDirection: 'row', gap: 10, backgroundColor: C.surface, borderWidth: 1, borderColor: C.line, borderRadius: R, padding: 12, marginBottom: 6 },
  regionT: { fontSize: 14.5, lineHeight: 22, color: C.text },
  seg: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 14 },
  vHead: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 16, marginBottom: 8 },
  vTitle: { fontFamily: F.serifBold, fontSize: 19, lineHeight: 26, color: C.brandDark },
  vNote: { fontSize: 14.5, lineHeight: 22, color: C.muted, fontStyle: 'italic', marginBottom: 10 },
  prayer: { backgroundColor: C.surface, borderWidth: 1, borderColor: C.line, borderRadius: R, paddingHorizontal: 16, paddingVertical: 14 },
  pt: { fontFamily: F.serif, color: C.text, marginBottom: 12 },
  fs: { minWidth: 48, minHeight: 44, borderRadius: 8, borderWidth: 1, borderColor: C.line, backgroundColor: C.surface, alignItems: 'center', justifyContent: 'center' },
  fsT: { fontSize: 15, fontWeight: '700', color: C.brand },
});
