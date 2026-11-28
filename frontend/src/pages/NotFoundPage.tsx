import { Link } from 'react-router';

export function NotFoundPage() {
  return (
    <section className="mt-16 space-y-4 text-center">
      <h1 className="text-2xl font-bold">페이지를 찾을 수 없습니다</h1>
      <Link to="/lobby" className="text-berry underline">
        로비로 돌아가기
      </Link>
    </section>
  );
}
