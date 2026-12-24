import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Bullets, Button, H2, List, Muted, Row, Screen, Thumb } from '../../components/UI';
import Icon from '../../components/Icon';
import { CATEGORIES, GUIDES, hrefOf, prayer, prayersIn, search } from '../../lib/content';
import { LC, countdown, dayInfo, spotlight, todayJd, vnDate } from '../../lib/dates';
import { C, F, R } from '../../theme';

function Spotlight({ x }) {
  const router = useRouter();
  const p = prayer(x.e.prayer);
  const when = (x.e.lunar ? 'Ngày ' + x.l.day + ' ' + LC.lunarMonthName(x.l.month, x.l.leap) + ' âm lịch · ' : '') + LC.WEEKDAYS[LC.weekday(x.jd)] + ', ' + vnDate(x.s);
  return (
    <View style={st.spot}>
      <View style={st.spotTop}>
        <Thumb item={p} size={76} />
        <View style={{ flex: 1 }}>
          <Text style={st.kicker}>SẮP ĐẾN · {countdown(x.diff).toUpperCase()}</Text>
          <Text style={st.spotH}>{x.e.name}</Text>
          <Muted>{when}</Muted>
        </View>
      </View>
      {p.prep ? (
        <>
          <Text style={st.spotSub}>Cần chuẩn bị</Text>
          <Bullets items={p.prep} check />
        </>
      ) : null}
      {p.time ? (
        <Text style={st.spotT}>
          <Text style={{ fontWeight: '700' }}>Giờ cúng: </Text>
          {p.time}
        </Text>
      ) : null}
      <Button label={'Xem ' + p.title.charAt(0).toLowerCase() + p.title.slice(1)} onPress={() => router.push(hrefOf(p))} style={{ marginTop: 12 }} />
    </View>
  );
}

function Today({ jd }) {
  const router = useRouter();
  const d = dayInfo(jd);
  return (
    <Pressable onPress={() => router.navigate('/lich')} style={({ pressed }) => [st.today, pressed && { opacity: 0.85 }]} accessibilityRole="link">
      <View style={st.todayNum}>
        <Text style={st.todayD}>{d.l.day}</Text>
        <Text style={st.todayM}>th {d.l.month}</Text>
      </View>
      <View style={{ flex: 1 }}>
        <Text style={st.todayH}>
          Hôm nay {d.wd.toLowerCase()}, {vnDate(d.s)}
        </Text>
        <Text style={st.todayS}>
          Âm lịch: ngày {d.l.day} {LC.lunarMonthName(d.l.month, d.l.leap)} năm {d.canYear}
        </Text>
        <Text style={[st.todayS, { color: d.good ? C.good : C.muted }]}>
          {d.good ? 'Ngày hoàng đạo' : 'Ngày hắc đạo'} ({d.star.name}) · Giờ tốt: {d.goodHours.slice(0, 3).map((h) => h.chi).join(', ')}…
        </Text>
      </View>
      <Icon name="right" size={18} color={C.muted} />
    </Pressable>
  );
}

export default function Home() {
  const [q, setQ] = useState('');
  const jd = todayJd();
  const spot = useMemo(() => spotlight(jd), [jd]);
  const results = useMemo(() => search(q), [q]);

  return (
    <Screen>
      <View style={st.search}>
        <Icon name="search" size={20} color={C.muted} />
        <TextInput
          value={q}
          onChangeText={setQ}
          placeholder="Tìm bài khấn: mùng 1, ông Táo, nhập trạch…"
          placeholderTextColor="#9C8977"
          style={st.input}
          returnKeyType="search"
          autoCorrect={false}
          accessibilityLabel="Tìm bài văn khấn"
        />
        {q ? (
          <Pressable onPress={() => setQ('')} hitSlop={10} accessibilityLabel="Xóa">
            <Icon name="close" size={18} color={C.muted} />
          </Pressable>
        ) : null}
      </View>

      {q.trim() ? (
        results.length ? (
          <List>
            {results.map((r, i) => (
              <Row key={hrefOf(r.item)} title={r.item.title} sub={r.type} href={hrefOf(r.item)} last={i === results.length - 1} />
            ))}
          </List>
        ) : (
          <Muted style={{ textAlign: 'center', marginTop: 24 }}>Không tìm thấy bài nào. Thử gõ từ khác, có dấu hay không dấu đều được.</Muted>
        )
      ) : (
        <>
          {spot ? <Spotlight x={spot} /> : null}
          <Today jd={jd} />
          {CATEGORIES.map((c) => {
            const list = prayersIn(c.id);
            if (!list.length) return null;
            return (
              <View key={c.id}>
                <H2>{c.name}</H2>
                <List>
                  {list.map((p, i) => (
                    <Row key={p.slug} icon={c.icon} title={p.title} sub={p.occasion} href={hrefOf(p)} last={i === list.length - 1} />
                  ))}
                </List>
              </View>
            );
          })}
          <H2>Hỏi đáp thờ cúng</H2>
          <List>
            {GUIDES.slice(0, 4).map((g) => (
              <Row key={g.slug} icon="help" title={g.short || g.title} href={hrefOf(g)} />
            ))}
            <Row title={'Xem tất cả ' + GUIDES.length + ' câu hỏi'} href="/hoi-dap" last />
          </List>
          <List>
            <Row icon="info" title="Giới thiệu, liên hệ" href="/gioi-thieu" last />
          </List>
        </>
      )}
    </Screen>
  );
}

const st = StyleSheet.create({
  search: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: C.surface, borderWidth: 1, borderColor: C.line, borderRadius: R, paddingHorizontal: 12, minHeight: 48, marginBottom: 14 },
  input: { flex: 1, fontSize: 16, color: C.text, paddingVertical: 10 },
  spot: { backgroundColor: C.goldTint, borderWidth: 1, borderColor: C.gold, borderRadius: R, padding: 14, marginBottom: 14 },
  spotTop: { flexDirection: 'row', gap: 12, alignItems: 'center', marginBottom: 4 },
  kicker: { fontSize: 12, fontWeight: '800', letterSpacing: 0.6, color: C.red },
  spotH: { fontFamily: F.serifBold, fontSize: 21, lineHeight: 28, color: C.brandDark },
  spotSub: { fontFamily: F.serifBold, fontSize: 15, color: C.brandDark, marginTop: 10, marginBottom: 2 },
  spotT: { fontSize: 15, lineHeight: 22, color: C.text, marginTop: 4 },
  today: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: C.surface, borderWidth: 1, borderColor: C.line, borderRadius: R, padding: 12, marginBottom: 4 },
  todayNum: { width: 58, height: 62, borderRadius: 8, backgroundColor: C.brand, alignItems: 'center', justifyContent: 'center' },
  todayD: { color: '#fff', fontFamily: F.serifBold, fontSize: 24, lineHeight: 30 },
  todayM: { color: C.goldSoft, fontSize: 12, fontWeight: '600' },
  todayH: { fontSize: 15.5, fontWeight: '700', color: C.text },
  todayS: { fontSize: 13.5, lineHeight: 19, color: C.muted, marginTop: 2 },
});
