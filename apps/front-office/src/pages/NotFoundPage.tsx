import { Link } from 'react-router';

export function NotFoundPage() {
  return (
    <section>
      <h2>Page introuvable</h2>
      <Link to="/">Retour au catalogue</Link>
    </section>
  );
}
