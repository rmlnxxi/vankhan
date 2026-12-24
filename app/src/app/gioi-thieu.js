import { Linking } from 'react-native';
import { Stack } from 'expo-router';
import Constants from 'expo-constants';
import { H1, H2, List, Muted, P, Row, Screen } from '../components/UI';
import { CONTENT_INFO } from '../lib/content';

const EMAIL = 'lienhe@vankhan.org';

// Ngày của bộ nội dung đang dùng (đóng gói sẵn hoặc tải qua mạng), theo giờ Việt Nam
function contentDate() {
  const t = new Date(new Date(CONTENT_INFO.builtAt).getTime() + 7 * 3600 * 1000);
  if (isNaN(t)) return '';
  const p = (n) => String(n).padStart(2, '0');
  return p(t.getUTCDate()) + '/' + p(t.getUTCMonth() + 1) + '/' + t.getUTCFullYear();
}

export default function About() {
  return (
    <>
      <Stack.Screen options={{ title: 'Giới thiệu' }} />
      <Screen>
        <H1>Văn Khấn</H1>
        <P style={{ marginBottom: 10 }}>
          Tuyển tập bài văn khấn cổ truyền Việt Nam theo từng dịp: mùng 1, ngày Rằm, lễ Tết, ngày giỗ, nhà cửa, Thần Tài… kèm lịch âm, ngày giờ hoàng đạo và nhắc lịch cúng.
        </P>
        <P style={{ marginBottom: 10 }}>
          Toàn bộ nội dung có sẵn trong app, đọc được cả khi không có mạng. App không cần tài khoản; bài đã lưu, cỡ chữ và ngày giỗ chỉ lưu trên máy của bạn.
        </P>
        <H2>Link mua tham khảo</H2>
        <P style={{ marginBottom: 10 }}>
          Một số bài có link “Tham khảo… trên Shopee” để bạn xem mẫu và giá đồ lễ, đồ thờ. Đây là link liên kết: Văn Khấn có thể nhận một khoản hoa hồng nhỏ khi bạn mua, giá của bạn không thay đổi.
        </P>
        <H2>Liên hệ</H2>
        <List>
          <Row icon="info" title={'Góp ý, báo lỗi: ' + EMAIL} onPress={() => Linking.openURL('mailto:' + EMAIL)} />
          <Row icon="book" title="Website vankhan.org" onPress={() => Linking.openURL('https://vankhan.org/')} />
          <Row icon="info" title="Chính sách bảo mật" onPress={() => Linking.openURL('https://vankhan.org/chinh-sach-bao-mat/#app')} last />
        </List>
        <Muted>Ảnh trong app lấy từ Wikimedia Commons, ghi rõ tác giả và giấy phép dưới mỗi ảnh.{'\n'}
          Phiên bản {Constants.expoConfig ? Constants.expoConfig.version : ''} · Nội dung cập nhật {contentDate()}
        </Muted>
      </Screen>
    </>
  );
}
