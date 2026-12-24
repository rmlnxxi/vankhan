import { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Bullets, Button, Card, H2, List, Muted, Row, Screen } from '../../components/UI';
import Icon from '../../components/Icon';
import { hrefOf, prayer } from '../../lib/content';
import { LC, countdown, dayInfo, giosOn, monthGrid, nextLunarAnniversary, occasionsOn, todayJd, upcomingEvents, vnDate } from '../../lib/dates';
import { useStore } from '../../lib/store';
import { C, F } from '../../theme';

const WD = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];

function Grid({ y, m, sel, today, onSel, gioDays }) {
  const cells = useMemo(() => monthGrid(y, m), [y, m]);
  return (
    <View>
      <View style={st.wRow}>
        {WD.map((w, i) => (
          <Text key={w} style={[st.wd, i === 6 && { color: C.red }]}>{w}</Text>
        ))}
      </View>
      <View style={st.grid}>
        {cells.map((c) => {
          const isToday = c.jd === today;
          const isSel = c.jd === sel;
          const lunar = c.l.day === 1 ? c.l.day + '/' + c.l.month + (c.l.leap ? 'N' : '') : String(c.l.day);
          return (
            <Pressable
              key={c.jd}
              onPress={() => onSel(c.jd)}
              style={[st.cell, !c.inMonth && { opacity: 0.35 }]}
              accessibilityRole="button"
              accessibilityLabel={vnDate(c.s) + ', âm lịch ' + c.l.day + ' tháng ' + c.l.month + (c.good ? ', hoàng đạo' : '')}
            >
              <View style={[st.cellIn, c.good && st.cellGood, isSel && st.cellSel]}>
                <View style={[st.num, isToday && st.numToday]}>
                  <Text style={[st.solar, c.good && { color: C.good }, isToday && { color: '#fff' }]}>{c.s.d}</Text>
                </View>
                <Text style={[st.lunar, (c.l.day === 1 || c.l.day === 15) && { color: C.red, fontWeight: '700' }]}>{lunar}</Text>
                {c.hasEvent || gioDays.has(c.jd) ? <View style={[st.dot, !c.hasEvent && { backgroundColor: C.goldDark }]} /> : null}
              </View>
            </Pressable>
          );
        })}
      </View>
      <View style={st.legend}>
        <View style={[st.lg, { backgroundColor: C.goodBg, borderColor: '#BFD6AE' }]} />
        <Muted style={{ fontSize: 12.5 }}>Hoàng đạo</Muted>
        <View style={[st.lg, { backgroundColor: C.red, borderRadius: 8, borderColor: C.red }]} />
        <Muted style={{ fontSize: 12.5 }}>Hôm nay</Muted>
        <View style={st.dot2} />
        <Muted style={{ fontSize: 12.5 }}>Ngày lễ</Muted>
        <View style={[st.dot2, { backgroundColor: C.goldDark }]} />
        <Muted style={{ fontSize: 12.5 }}>Ngày giỗ</Muted>
      </View>
    </View>
  );
}

function DayDetail({ jd, gioList }) {
  const router = useRouter();
  const d = dayInfo(jd);
  const occ = occasionsOn(jd);
  const gios = giosOn(jd, gioList);
  return (
    <Card>
      <Text style={st.dTitle}>
        {d.wd}, {vnDate(d.s)}
      </Text>
      <Text style={st.dLunar}>
        Âm lịch: ngày {d.l.day} {LC.lunarMonthName(d.l.month, d.l.leap)} năm {d.canYear}
      </Text>
      <Muted>
        Ngày {d.canDay}, tháng {d.canMonth}, năm {d.canYear} · Tiết {d.tiet}
      </Muted>
      <View style={[st.badge, { backgroundColor: d.good ? C.goodBg : C.lineSoft }]}>
        <Text style={{ color: d.good ? C.good : C.muted, fontWeight: '700' }}>
          {d.good ? 'Ngày hoàng đạo' : 'Ngày hắc đạo'} · sao {d.star.name}
        </Text>
      </View>
      {gios.map((g) => (
        <View key={g.id} style={st.occ}>
          <View style={st.occHead}>
            <Icon name="incense" size={20} color={C.goldDark} />
            <Text style={[st.evT, { color: C.goldDark }]}>Giỗ {g.name}</Text>
          </View>
          <Muted>Ngày mất {g.day}/{g.month} âm lịch</Muted>
          <Pressable onPress={() => router.push('/van-khan/ngay-gio')} hitSlop={6} style={{ marginTop: 6 }}>
            <Text style={st.evL}>Văn khấn ngày giỗ ›</Text>
          </Pressable>
        </View>
      ))}
      {occ.map((o) => {
        const p = o.prayer && prayer(o.prayer);
        return (
          <View key={o.name} style={p ? st.occ : st.occPlain}>
            <View style={st.occHead}>
              <Icon name="star" size={18} color={C.red} />
              <Text style={st.evT}>{o.name}</Text>
            </View>
            {p && p.prep ? (
              <>
                <Text style={st.occSub}>Cần chuẩn bị</Text>
                <Bullets items={p.prep} check />
              </>
            ) : null}
            {p && p.time ? (
              <Text style={st.occTime}>
                <Text style={{ fontWeight: '700' }}>Giờ cúng: </Text>
                {p.time}
              </Text>
            ) : null}
            {p ? <Button label="Xem bài khấn" kind="secondary" onPress={() => router.push(hrefOf(p))} style={{ marginTop: 10, alignSelf: 'flex-start' }} /> : null}
          </View>
        );
      })}
      <Text style={st.sub}>Giờ hoàng đạo (giờ tốt)</Text>
      <View style={st.hours}>
        {d.goodHours.map((h) => (
          <View key={h.chi} style={st.hour}>
            <Text style={st.hourC}>{h.chi}</Text>
            <Text style={st.hourR}>{h.range}</Text>
          </View>
        ))}
      </View>
      <Text style={st.sub}>Giờ hắc đạo</Text>
      <Muted>{d.badHours.map((h) => h.chi + ' (' + h.range + ')').join(', ')}</Muted>
      <Text style={st.sub}>Hướng xuất hành</Text>
      <Muted>
        Hỷ thần: {d.dir.hyThan} · Tài thần: {d.dir.taiThan}
      </Muted>
      <Text style={st.sub}>Tuổi xung khắc</Text>
      <Muted>Ngày xung tuổi {d.clash}</Muted>
    </Card>
  );
}

export default function Calendar() {
  const today = todayJd();
  const t = LC.jdToDate(today);
  const [ym, setYm] = useState({ y: t.y, m: t.m });
  const [sel, setSel] = useState(today);
  const { state } = useStore();
  const params = useLocalSearchParams();
  const scroll = useRef(null);
  // Mở từ thông báo: /lich?d=YYYY-MM-DD&t=… → chọn đúng ngày đó (đặt state ngay khi tham số đổi)
  const linkKey = params.d ? params.d + '|' + (params.t || '') : '';
  const [seenKey, setSeenKey] = useState('');
  if (linkKey !== seenKey) {
    setSeenKey(linkKey);
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(params.d || ''));
    if (m) {
      setYm({ y: +m[1], m: +m[2] });
      setSel(LC.jdFromDate(+m[3], +m[2], +m[1]));
    }
  }
  // Mở từ thông báo: cuộn thẳng tới phần chi tiết ngày (dịp gì, cần chuẩn bị gì, giỗ ai)
  const pendingScroll = useRef(false);
  const detailY = useRef(0);
  useEffect(() => {
    if (!linkKey) return;
    pendingScroll.current = true;
    if (detailY.current && scroll.current) {
      scroll.current.scrollTo({ y: Math.max(0, detailY.current - 8), animated: true });
      pendingScroll.current = false;
    }
  }, [linkKey]);
  const onDetailLayout = (e) => {
    detailY.current = e.nativeEvent.layout.y;
    if (pendingScroll.current && scroll.current) {
      scroll.current.scrollTo({ y: Math.max(0, detailY.current - 8), animated: true });
      pendingScroll.current = false;
    }
  };
  // Ngày giỗ trong tháng đang xem (đánh dấu trên lưới)
  const gioDays = useMemo(() => {
    const set = new Set();
    const from = LC.jdFromDate(1, ym.m, ym.y) - 7;
    state.gio.forEach((g) => {
      const n = nextLunarAnniversary(g.day, g.month, from);
      if (n) set.add(n.jd);
    });
    return set;
  }, [state.gio, ym]);
  const move = (d) => {
    setYm(({ y, m }) => {
      const n = m + d;
      return n < 1 ? { y: y - 1, m: 12 } : n > 12 ? { y: y + 1, m: 1 } : { y, m: n };
    });
  };
  const goToday = () => {
    setYm({ y: t.y, m: t.m });
    setSel(today);
  };
  const ev = useMemo(() => upcomingEvents(today, 400, 10), [today]);
  const first = LC.solar2lunar(1, ym.m, ym.y);
  const lastD = LC.jdToDate(LC.jdFromDate(1, ym.m === 12 ? 1 : ym.m + 1, ym.m === 12 ? ym.y + 1 : ym.y) - 1);
  const last = LC.solar2lunar(lastD.d, lastD.m, lastD.y);
  const lunarSpan =
    LC.lunarMonthName(first.month, first.leap) +
    (last.month !== first.month || last.leap !== first.leap ? ' – ' + LC.lunarMonthName(last.month, last.leap).replace('tháng ', '') : '') +
    ' năm ' + LC.canChiYear(last.year);

  return (
    <Screen scrollRef={scroll}>
      <View style={st.head}>
        <Pressable onPress={() => move(-1)} style={st.nav} accessibilityLabel="Tháng trước" hitSlop={6}>
          <Icon name="left" size={22} />
        </Pressable>
        <View style={{ flex: 1, alignItems: 'center' }}>
          <Text style={st.month}>
            Tháng {ym.m}/{ym.y}
          </Text>
          <Muted style={{ fontSize: 12.5 }}>
            Âm lịch {lunarSpan}
          </Muted>
        </View>
        <Pressable onPress={() => move(1)} style={st.nav} accessibilityLabel="Tháng sau" hitSlop={6}>
          <Icon name="right" size={22} />
        </Pressable>
      </View>
      {ym.y !== t.y || ym.m !== t.m || sel !== today ? (
        <Pressable onPress={goToday} style={st.todayBtn}>
          <Text style={{ color: C.brand, fontWeight: '700' }}>Về hôm nay</Text>
        </Pressable>
      ) : null}
      <Card style={{ padding: 8 }}>
        <Grid y={ym.y} m={ym.m} sel={sel} today={today} onSel={setSel} gioDays={gioDays} />
      </Card>
      <View onLayout={onDetailLayout}>
        <DayDetail jd={sel} gioList={state.gio} />
      </View>
      <H2>Ngày lễ sắp tới</H2>
      <List>
        {ev.map((x, i) => {
          const p = x.e.prayer && prayer(x.e.prayer);
          return (
            <Row
              key={x.jd + x.e.name}
              title={x.e.name}
              sub={vnDate(x.s) + (x.e.lunar ? ' · âm ' + x.l.day + '/' + x.l.month : '') + ' · ' + countdown(x.diff)}
              onPress={p ? undefined : () => {}}
              href={p ? hrefOf(p) : undefined}
              right={p ? undefined : <View />}
              last={i === ev.length - 1}
            />
          );
        })}
      </List>
    </Screen>
  );
}

const CELL = `${100 / 7}%`;
const st = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', marginBottom: 10 },
  nav: { width: 48, height: 48, borderRadius: 24, backgroundColor: C.surface, borderWidth: 1, borderColor: C.line, alignItems: 'center', justifyContent: 'center' },
  month: { fontFamily: F.serifBold, fontSize: 20, color: C.brandDark },
  todayBtn: { alignSelf: 'center', paddingHorizontal: 14, paddingVertical: 6, marginBottom: 8 },
  wRow: { flexDirection: 'row' },
  wd: { width: CELL, textAlign: 'center', fontSize: 12.5, fontWeight: '700', color: C.muted, paddingVertical: 6 },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  cell: { width: CELL, aspectRatio: 0.86, padding: 2 },
  cellIn: { flex: 1, alignItems: 'center', justifyContent: 'center', borderRadius: 8, borderWidth: 2, borderColor: 'transparent' },
  cellGood: { backgroundColor: C.goodBg },
  cellSel: { borderColor: C.brand },
  num: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  numToday: { backgroundColor: C.red },
  solar: { fontSize: 17, fontWeight: '700', color: C.text },
  lunar: { fontSize: 11, color: C.muted, marginTop: -1 },
  dot: { position: 'absolute', top: 3, right: 4, width: 6, height: 6, borderRadius: 3, backgroundColor: C.red },
  legend: { flexDirection: 'row', alignItems: 'center', gap: 6, justifyContent: 'center', paddingTop: 8, paddingBottom: 2 },
  lg: { width: 14, height: 14, borderRadius: 4, borderWidth: 1, marginLeft: 6 },
  dot2: { width: 6, height: 6, borderRadius: 3, backgroundColor: C.red, marginLeft: 8 },
  dTitle: { fontFamily: F.serifBold, fontSize: 18, color: C.brandDark },
  dLunar: { fontSize: 15.5, fontWeight: '700', color: C.text, marginTop: 2, marginBottom: 2 },
  badge: { alignSelf: 'flex-start', paddingHorizontal: 10, paddingVertical: 5, borderRadius: 999, marginTop: 8 },
  evT: { flex: 1, fontSize: 15.5, fontWeight: '700', color: C.red },
  evL: { color: C.brand, fontWeight: '700' },
  occ: { backgroundColor: C.goldTint, borderWidth: 1, borderColor: C.gold, borderRadius: 10, padding: 12, marginTop: 12 },
  occPlain: { marginTop: 10 },
  occHead: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 28 },
  occSub: { fontFamily: F.serifBold, fontSize: 15, color: C.brandDark, marginTop: 8, marginBottom: 2 },
  occTime: { fontSize: 14.5, lineHeight: 21, color: C.text, marginTop: 4 },
  sub: { fontFamily: F.serifBold, fontSize: 15, color: C.brandDark, marginTop: 14, marginBottom: 4 },
  hours: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  hour: { backgroundColor: C.goodBg, borderRadius: 8, paddingHorizontal: 8, paddingVertical: 6, width: '23.5%' },
  hourC: { fontWeight: '800', color: C.good, fontSize: 14.5 },
  hourR: { color: C.text, fontSize: 13 },
});
