import { useLocalSearchParams } from 'expo-router';
import ArticleView from '../../components/ArticleView';
import { P, Screen } from '../../components/UI';
import { guide } from '../../lib/content';

export default function GuideScreen() {
  const { slug } = useLocalSearchParams();
  const g = guide(slug);
  if (!g) return <Screen><P>Không tìm thấy câu hỏi.</P></Screen>;
  return <ArticleView a={g} headerTitle="Hỏi đáp" />;
}
