import { Link } from 'react-router';

const MENUS = [
  { to: '/play', title: '혼자 하기', description: '최고 점수에 도전' },
  { to: '/battle', title: '1:1 대전', description: '같은 재료 순서로 실시간 대결' },
  { to: '/ranking', title: '랭킹', description: '최고 점수 순위' },
] as const;

export function LobbyPage() {
  return (
    <section className="mt-8 grid gap-4 sm:grid-cols-3">
      {MENUS.map((menu) => (
        <Link
          key={menu.to}
          to={menu.to}
          className="rounded-2xl border border-dough bg-white p-6 transition hover:-translate-y-0.5 hover:shadow-md"
        >
          <h2 className="text-lg font-bold">{menu.title}</h2>
          <p className="mt-1 text-sm text-cocoa/70">{menu.description}</p>
        </Link>
      ))}
    </section>
  );
}
