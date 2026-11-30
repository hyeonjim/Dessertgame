import { useText } from '@/features/language/messages';
import { withModifier } from '@/shared/utils/className';

import { useRankingNotice } from '../useRankingNotice';

import { RankBadge } from './RankBadge';

/** 랭킹을 실시간으로 갱신하고, 누군가 1~3등 기록을 세우면 오른쪽 위에 알림창을 띄운다. 로비와 혼자 하기에서 쓴다. */
export function RankingToast() {
  const leader = useRankingNotice();
  const text = useText();

  return (
    <div className="rank-toast-area" role="status">
      {leader && (
        // 새 소식이 오면 key가 바뀌어 애니메이션이 처음부터 다시 돈다.
        <div
          key={`${leader.rank}-${leader.nickname}`}
          className={withModifier('rank-toast', `top${leader.rank}`)}
        >
          <RankBadge rank={leader.rank} />
          <p className="rank-toast-message">{text.ranking.changed(leader.nickname, leader.rank)}</p>
        </div>
      )}
    </div>
  );
}
