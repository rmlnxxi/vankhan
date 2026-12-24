import { StyleSheet, Text, View } from 'react-native';
import { Stack } from 'expo-router';
import { Blocks, BuyNote, Figure, H1, H2, List, Row, Screen } from './UI';
import FavButton from './FavButton';
import { hrefOf, prayer, relatedArticles } from '../lib/content';
import { C, R } from '../theme';

// Bài phụ (kind 'article') và hỏi đáp (kind 'guide') dùng chung một khung
export default function ArticleView({ a, headerTitle }) {
  const forSlugs = a.kind === 'guide' ? a.for : [a.parent].concat(a.alsoFor || []);
  const prayers = forSlugs.map(prayer).filter(Boolean);
  const more = relatedArticles(forSlugs, [], 7).filter((x) => x !== a).slice(0, 6);
  const usesBuy = JSON.stringify(a.blocks).includes('{mua:');
  return (
    <>
      <Stack.Screen options={{ title: headerTitle, headerRight: () => <FavButton href={hrefOf(a)} /> }} />
      <Screen>
        <H1>{a.title}</H1>
        {a.answer ? (
          <View style={st.answer}>
            <Text style={st.answerK}>Trả lời ngắn</Text>
            <Text style={st.answerT}>{a.answer}</Text>
          </View>
        ) : null}
        <Figure item={a} />
        <Blocks blocks={a.blocks} />
        {prayers.length ? (
          <>
            <H2>Bài văn khấn</H2>
            <List>
              {prayers.map((p, i) => (
                <Row key={p.slug} icon="book" title={p.title} href={hrefOf(p)} last={i === prayers.length - 1} />
              ))}
            </List>
          </>
        ) : null}
        {more.length ? (
          <>
            <H2>Bài viết liên quan</H2>
            <List>
              {more.map((x, i) => (
                <Row key={hrefOf(x)} icon={x.kind === 'guide' ? 'help' : 'tray'} title={x.title} href={hrefOf(x)} last={i === more.length - 1} />
              ))}
            </List>
          </>
        ) : null}
        {usesBuy ? <BuyNote /> : null}
      </Screen>
    </>
  );
}

const st = StyleSheet.create({
  answer: { backgroundColor: C.goodBg, borderLeftWidth: 4, borderLeftColor: C.good, borderRadius: R, padding: 12, marginVertical: 8 },
  answerK: { fontSize: 13, fontWeight: '800', color: C.good, textTransform: 'uppercase', letterSpacing: 0.4, marginBottom: 4 },
  answerT: { fontSize: 16, lineHeight: 25, color: C.text },
});
