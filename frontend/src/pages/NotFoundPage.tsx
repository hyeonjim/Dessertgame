import { Link } from 'react-router';

export function NotFoundPage() {
  return (
    <section className="not-found">
      <h1 className="page-title">페이지를 찾을 수 없습니다</h1>
      <Link to="/" className="link">
        로비로 돌아가기
      </Link>
    </section>
  );
}
