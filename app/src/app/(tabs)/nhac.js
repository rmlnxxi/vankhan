import { useCallback, useEffect, useMemo, useState } from 'react';
import { Alert, AppState, Linking, Platform, Pressable, StyleSheet, Switch, Text, TextInput, View } from 'react-native';
import { Button, Card, Chip, H2, List, Muted, P, Screen } from '../../components/UI';
import Icon from '../../components/Icon';
import { useStore } from '../../lib/store';
import { ensurePermission, planReminders, reschedule, sendTestNotification } from '../../lib/reminders';
import { countdown, nextLunarAnniversary, todayJd, vnDate } from '../../lib/dates';
import { useRouter } from 'expo-router';
import { C, F, R } from '../../theme';

const HOURS = [18, 19, 20, 21];

function Toggle({ title, sub, value, onChange, last }) {
  return (
    <View style={[st.tg, !last && st.line]}>
      <View style={{ flex: 1 }}>
        <Text style={st.tgT}>{title}</Text>
        <Muted style={{ fontSize: 13.5 }}>{sub}</Muted>
      </View>
      <Switch value={value} onValueChange={onChange} trackColor={{ true: C.brand2, false: C.line }} thumbColor="#fff" activeThumbColor="#fff" />
    </View>
  );
}

function Stepper({ label, value, min, max, onChange }) {
  return (
    <View style={{ flex: 1 }}>
      <Muted style={{ fontSize: 13 }}>{label}</Muted>
      <View style={st.step}>
        <Pressable onPress={() => onChange(value <= min ? max : value - 1)} style={st.stepB} accessibilityLabel={'Giảm ' + label}>
          <Text style={st.stepBT}>−</Text>
        </Pressable>
        <Text style={st.stepV}>{value}</Text>
        <Pressable onPress={() => onChange(value >= max ? min : value + 1)} style={st.stepB} accessibilityLabel={'Tăng ' + label}>
          <Text style={st.stepBT}>+</Text>
        </Pressable>
      </View>
    </View>
  );
}

function AddGio({ onAdd }) {
  const [name, setName] = useState('');
  const [day, setDay] = useState(1);
  const [month, setMonth] = useState(1);
  const add = () => {
    const n = name.trim();
    if (!n) return Alert.alert('Nhập tên người mất', 'Ví dụ: Ông nội, Bà ngoại, Cụ Nguyễn Văn A.');
    onAdd({ id: String(Date.now()), name: n, day, month });
    setName('');
    return null;
  };
  return (
    <Card>
      <Text style={st.formH}>Thêm ngày giỗ</Text>
      <TextInput value={name} onChangeText={setName} placeholder="Tên người mất (VD: Ông nội)" placeholderTextColor="#9C8977" style={st.input} maxLength={60} />
      <View style={{ flexDirection: 'row', gap: 12, marginTop: 10 }}>
        <Stepper label="Ngày (âm lịch)" value={day} min={1} max={30} onChange={setDay} />
        <Stepper label="Tháng (âm lịch)" value={month} min={1} max={12} onChange={setMonth} />
      </View>
      <Muted style={{ fontSize: 12.5, marginTop: 8 }}>Giỗ tính theo ngày mất âm lịch. Tháng thiếu không có ngày 30 thì nhắc vào ngày cuối tháng.</Muted>
      <Button label="Thêm ngày giỗ" icon="plus" onPress={add} style={{ marginTop: 12 }} />
    </Card>
  );
}

export default function Reminders() {
  const { state, update } = useStore();
  const router = useRouter();
  const [perm, setPerm] = useState(null);
  const r = state.remind;
  const set = (k, v) => update((s) => ({ ...s, remind: { ...s.remind, [k]: v } }));

  const check = useCallback(() => {
    ensurePermission(false).then(setPerm).catch(() => setPerm(false));
  }, []);
  useEffect(() => {
    check();
    const sub = AppState.addEventListener('change', (a) => a === 'active' && check());
    return () => sub.remove();
  }, [check]);

  const ask = async () => {
    const ok = await ensurePermission(true);
    setPerm(ok);
    if (ok) update((s) => ({ ...s, askedNotif: true, remind: { ...s.remind } })); // kích hoạt hẹn lại
    else if (Platform.OS !== 'web') Alert.alert('Chưa bật thông báo', 'Vào Cài đặt của máy, cho phép app Văn Khấn gửi thông báo.', [{ text: 'Để sau' }, { text: 'Mở Cài đặt', onPress: () => Linking.openSettings() }]);
  };

  const [testMsg, setTestMsg] = useState('');
  const test = async () => {
    const ok = await sendTestNotification(10);
    setPerm(ok);
    if (!ok) {
      setTestMsg('Chưa được phép gửi thông báo. Vào Cài đặt của máy, cho phép thông báo rồi thử lại.');
      return;
    }
    setTestMsg('Đã hẹn. Khoảng 10 giây nữa thông báo sẽ hiện. Có thể bấm nút Home để ra màn hình chính chờ, rồi bấm vào thông báo: app sẽ mở tab Lịch âm đúng ngày mùng 1 đó.');
    reschedule(state).catch(() => {}); // vừa được cấp quyền thì hẹn luôn các nhắc lịch thật
  };

  const jd = todayJd();
  const upcoming = useMemo(() => planReminders(r, state.gio).slice(0, 5), [r, state.gio]);
  const gios = state.gio
    .map((g) => ({ g, n: nextLunarAnniversary(g.day, g.month, jd) }))
    .sort((a, b) => (a.n ? a.n.jd : 1e9) - (b.n ? b.n.jd : 1e9));

  const remove = (g) =>
    Alert.alert('Xóa ngày giỗ?', g.name + ' (' + g.day + '/' + g.month + ' âm lịch)', [
      { text: 'Không', style: 'cancel' },
      { text: 'Xóa', style: 'destructive', onPress: () => update((s) => ({ ...s, gio: s.gio.filter((x) => x.id !== g.id) })) },
    ]);

  return (
    <Screen>
      {perm === false ? (
        <View style={st.warn}>
          <Icon name="bell" size={22} color={C.red} />
          <View style={{ flex: 1 }}>
            <Text style={{ fontWeight: '700', color: C.text, fontSize: 15 }}>Thông báo đang tắt</Text>
            <Muted>{Platform.OS === 'web' ? 'Nhắc lịch chỉ chạy trên app điện thoại.' : 'Bật để app nhắc trước ngày mùng 1, Rằm, lễ Tết và ngày giỗ.'}</Muted>
            {Platform.OS !== 'web' ? <Button label="Bật thông báo" onPress={ask} style={{ marginTop: 10, alignSelf: 'flex-start' }} /> : null}
          </View>
        </View>
      ) : null}

      <List>
        <Toggle title="Mùng 1 và ngày Rằm" sub="Nhắc tối hôm trước, kèm bài khấn" value={r.monthly} onChange={(v) => set('monthly', v)} />
        <Toggle title="Lễ Tết, dịp lớn" sub="Ông Táo, Tết, Thần Tài, Rằm tháng Bảy… nhắc trước 3–7 ngày để sắm sửa và tối hôm trước" value={r.events} onChange={(v) => set('events', v)} />
        <Toggle title="Ngày giỗ trong gia đình" sub="Nhắc trước 3 ngày và tối hôm trước" value={r.gio} onChange={(v) => set('gio', v)} last />
      </List>

      <Text style={st.label}>Giờ nhắc buổi tối</Text>
      <View style={{ flexDirection: 'row', gap: 8, marginBottom: 6 }}>
        {HOURS.map((h) => (
          <Chip key={h} label={h + ':00'} active={r.hour === h} onPress={() => set('hour', h)} />
        ))}
      </View>
      <Muted style={{ fontSize: 12.5 }}>Nhắc sớm trước vài ngày gửi lúc 8:00 sáng.</Muted>

      <H2>Ngày giỗ</H2>
      {gios.length ? (
        <List>
          {gios.map(({ g, n }, i) => (
            <View key={g.id} style={[st.gio, i < gios.length - 1 && st.line]}>
              <View style={{ flex: 1 }}>
                <Text style={st.tgT}>Giỗ {g.name}</Text>
                <Muted style={{ fontSize: 13.5 }}>
                  Ngày {g.day}/{g.month} âm lịch{n ? ' · lần tới ' + vnDate(n.s) + ' (' + countdown(n.jd - jd).toLowerCase() + ')' : ''}
                </Muted>
              </View>
              <Pressable onPress={() => remove(g)} hitSlop={10} style={st.del} accessibilityLabel={'Xóa ngày giỗ ' + g.name}>
                <Icon name="trash" size={20} color={C.muted} />
              </Pressable>
            </View>
          ))}
        </List>
      ) : (
        <P style={{ color: C.muted, marginBottom: 10 }}>Chưa có ngày giỗ nào. Thêm ngày giỗ ông bà, cha mẹ để app nhắc mỗi năm theo âm lịch.</P>
      )}
      <AddGio onAdd={(g) => update((s) => ({ ...s, gio: [...s.gio, g] }))} />

      {__DEV__ && Platform.OS !== 'web' ? (
        <Card style={{ marginTop: 18, borderStyle: 'dashed' }}>
          <Text style={st.formH}>Thử thông báo</Text>
          <Muted style={{ marginBottom: 10 }}>Chỉ hiện khi chạy thử (Expo Go), bản phát hành sẽ không có nút này.</Muted>
          <Button label="Gửi thử thông báo sau 10 giây" icon="bell" kind="secondary" onPress={test} />
          {testMsg ? <Text style={[st.regionT, { marginTop: 10 }]}>{testMsg}</Text> : null}
        </Card>
      ) : null}

      {upcoming.length ? (
        <>
          <H2>Sắp nhắc</H2>
          <List>
            {upcoming.map((x, i) => (
              <Pressable key={i} onPress={() => router.push(x.url)} style={({ pressed }) => [st.gio, i < upcoming.length - 1 && st.line, pressed && { backgroundColor: C.goldTint }]}>
                <View style={{ flex: 1 }}>
                  <Text style={st.tgT}>{x.title}</Text>
                  <Text style={st.regionT}>{x.body}</Text>
                  <Muted style={{ fontSize: 12.5 }}>
                    Báo lúc {String(x.date.getHours()).padStart(2, '0')}:00 ngày {vnDate({ d: x.date.getDate(), m: x.date.getMonth() + 1, y: x.date.getFullYear() })}
                  </Muted>
                </View>
                <Icon name="right" size={18} color={C.muted} />
              </Pressable>
            ))}
          </List>
        </>
      ) : null}
    </Screen>
  );
}

const st = StyleSheet.create({
  warn: { flexDirection: 'row', gap: 10, backgroundColor: '#FBEDE9', borderLeftWidth: 4, borderLeftColor: C.red, borderRadius: R, padding: 12, marginBottom: 14 },
  tg: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, minHeight: 64 },
  line: { borderBottomWidth: 1, borderBottomColor: C.lineSoft },
  tgT: { fontSize: 16, fontWeight: '700', color: C.text, marginBottom: 2 },
  label: { fontFamily: F.serifBold, fontSize: 15.5, color: C.brandDark, marginBottom: 8 },
  gio: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 14, paddingVertical: 12 },
  del: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  formH: { fontFamily: F.serifBold, fontSize: 16, color: C.brandDark, marginBottom: 10 },
  input: { borderWidth: 1, borderColor: C.line, borderRadius: 8, paddingHorizontal: 12, minHeight: 48, fontSize: 16, color: C.text, backgroundColor: C.bg },
  step: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: C.line, borderRadius: 8, marginTop: 4, backgroundColor: C.bg },
  stepB: { width: 44, height: 46, alignItems: 'center', justifyContent: 'center' },
  stepBT: { fontSize: 22, color: C.brand, fontWeight: '700' },
  regionT: { fontSize: 14.5, lineHeight: 21, color: C.text },
  stepV: { flex: 1, textAlign: 'center', fontSize: 18, fontWeight: '700', color: C.text },
});
