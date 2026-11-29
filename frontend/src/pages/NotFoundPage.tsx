import { Link } from 'react-router';

import { useText } from '@/features/language/messages';

export function NotFoundPage() {
  const text = useText();

  return (
    <section className="not-found">
      <h1 className="page-title">{text.notFound.title}</h1>
      <Link to="/" className="link">
        {text.notFound.backToLobby}
      </Link>
    </section>
  );
}
