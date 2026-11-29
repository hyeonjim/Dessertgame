import trophyImage from '@/assets/ranking/trophy.webp';
import { useText } from '@/features/language/messages';
import { MyRankingCard } from '@/features/ranking/components/MyRankingCard';
import { RankingTable } from '@/features/ranking/components/RankingTable';

/** 랭킹 페이지에 보여 줄 인원 */
const RANKING_PAGE_LIMIT = 100;

/** 랭킹. 내 순위 + 상위 100명 */
export function RankingPage() {
  const text = useText();

  return (
    <section className="page ranking-page">
      <h1 className="page-title ranking-title">
        <img src={trophyImage} alt="" className="ranking-trophy" />
        {text.ranking.title}
      </h1>

      <MyRankingCard />

      <RankingTable limit={RANKING_PAGE_LIMIT} />
    </section>
  );
}
