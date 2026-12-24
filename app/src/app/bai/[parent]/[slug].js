import { useLocalSearchParams } from 'expo-router';
import ArticleView from '../../../components/ArticleView';
import { P, Screen } from '../../../components/UI';
import { article } from '../../../lib/content';

export default function ArticleScreen() {
  const { parent, slug } = useLocalSearchParams();
  const a = article(parent, slug);
  if (!a) return <Screen><P>Không tìm thấy bài viết.</P></Screen>;
  return <ArticleView a={a} headerTitle={a.short || 'Bài viết'} />;
}
