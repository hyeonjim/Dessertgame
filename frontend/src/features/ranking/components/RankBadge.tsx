import rank1Image from '@/assets/ranking/rank-1.webp';
import rank2Image from '@/assets/ranking/rank-2.webp';
import rank3Image from '@/assets/ranking/rank-3.webp';
import { withModifier } from '@/shared/utils/className';

/** 1~3등 별 메달 이미지 (금·은·동) */
const RANK_MEDALS: Record<number, string> = {
  1: rank1Image,
  2: rank2Image,
  3: rank3Image,
};

/** 순위 표시. 1~3등은 숫자를 얹은 별 메달, 4등부터는 숫자만. 로비 랭킹 표와 혼자 하기 랭킹 카드에서 같이 쓴다. */
export function RankBadge({ rank }: { rank: number }) {
  const medal = RANK_MEDALS[rank];
  if (!medal) return <span className="rank-number">{rank}</span>;

  return (
    <span className={withModifier('rank-medal', String(rank))}>
      <img src={medal} alt="" className="rank-medal-image" />
      <span className="rank-medal-number">{rank}</span>
    </span>
  );
}
