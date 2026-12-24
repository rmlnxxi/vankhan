// Dữ liệu người dùng lưu trên máy (không tài khoản, không gửi đi đâu):
// bài đã lưu, cỡ chữ, cài đặt nhắc lịch, danh sách ngày giỗ.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, createElement, useCallback, useContext, useEffect, useMemo, useState } from 'react';

const KEY = 'vk-state-v1';

export const DEFAULT_STATE = {
  favs: [], // đường dẫn trong app: '/van-khan/mung-1', '/hoi-dap/x'
  fontStep: 1,
  remind: {
    monthly: true, // mùng 1, Rằm: nhắc tối hôm trước
    events: true, // dịp lớn (ông Táo, Tết, Rằm tháng Bảy…): nhắc trước vài ngày + hôm trước
    gio: true, // ngày giỗ đã thêm
    hour: 19, // giờ nhắc buổi tối
  },
  gio: [], // { id, name, day, month, note }
  askedNotif: false,
};

const Ctx = createContext(null);

export function StoreProvider({ children }) {
  const [state, setState] = useState(DEFAULT_STATE);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem(KEY)
      .then((raw) => {
        if (raw) {
          const s = JSON.parse(raw);
          setState({ ...DEFAULT_STATE, ...s, remind: { ...DEFAULT_STATE.remind, ...(s.remind || {}) } });
        }
      })
      .catch(() => {})
      .finally(() => setReady(true));
  }, []);

  const update = useCallback((fn) => {
    setState((prev) => {
      const next = typeof fn === 'function' ? fn(prev) : { ...prev, ...fn };
      AsyncStorage.setItem(KEY, JSON.stringify(next)).catch(() => {});
      return next;
    });
  }, []);

  const value = useMemo(() => ({ state, ready, update }), [state, ready, update]);
  return createElement(Ctx.Provider, { value }, children);
}

export const useStore = () => useContext(Ctx);

export function useFav(href) {
  const { state, update } = useStore();
  const on = state.favs.includes(href);
  const toggle = () =>
    update((s) => ({ ...s, favs: on ? s.favs.filter((x) => x !== href) : [href, ...s.favs] }));
  return [on, toggle];
}
