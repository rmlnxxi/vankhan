import { List, P, Row, Screen } from '../../components/UI';
import { article, guide, hrefOf, prayer } from '../../lib/content';
import { useStore } from '../../lib/store';
import { C } from '../../theme';

// '/van-khan/x' | '/bai/x' | '/hoi-dap/x' → mục nội dung
function resolve(href) {
  const [, kind, a, b] = href.split('/');
  const x = kind === 'van-khan' ? prayer(a) : kind === 'bai' ? article(a, b) : kind === 'hoi-dap' ? guide(a) : null;
  return x ? { x, icon: kind === 'van-khan' ? 'book' : kind === 'hoi-dap' ? 'help' : 'tray', sub: kind === 'van-khan' ? x.occasion : kind === 'hoi-dap' ? 'Hỏi đáp' : 'Bài viết' } : null;
}

export default function Saved() {
  const { state } = useStore();
  const items = state.favs.map(resolve).filter(Boolean);
  return (
    <Screen>
      {items.length ? (
        <List>
          {items.map(({ x, icon, sub }, i) => (
            <Row key={hrefOf(x)} icon={icon} title={x.title} sub={sub} href={hrefOf(x)} last={i === items.length - 1} />
          ))}
        </List>
      ) : (
        <P style={{ color: C.muted, textAlign: 'center', marginTop: 32, paddingHorizontal: 16 }}>
          Chưa lưu bài nào. Khi đọc bài khấn, bấm biểu tượng trái tim ở góc trên để lưu lại, lần sau mở nhanh hơn.
        </P>
      )}
    </Screen>
  );
}
