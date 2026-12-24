import { Stack } from 'expo-router';
import { H1, List, Muted, Row, Screen } from '../../components/UI';
import { GUIDES, hrefOf } from '../../lib/content';

export default function GuideList() {
  return (
    <>
      <Stack.Screen options={{ title: 'Hỏi đáp' }} />
      <Screen>
        <H1>Hỏi đáp thờ cúng</H1>
        <Muted style={{ marginBottom: 12 }}>Những câu hỏi nhiều người thắc mắc: bàn thờ, chung cư, chuyển nhà, đồ lễ, vàng mã…</Muted>
        <List>
          {GUIDES.map((g, i) => (
            <Row key={g.slug} icon="help" title={g.title} href={hrefOf(g)} last={i === GUIDES.length - 1} />
          ))}
        </List>
      </Screen>
    </>
  );
}
