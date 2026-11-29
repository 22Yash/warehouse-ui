import { Link } from "react-router-dom";

export function NotFoundPage() {
  return (
    <main className="status-page">
      <h1>Page not found</h1>
      <p>The page you requested does not exist.</p>
      <Link to="/" className="btn-secondary">
        Go to Warehouse Map
      </Link>
    </main>
  );
}
