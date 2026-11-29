import { Link } from "react-router-dom";

export function NotAuthorizedPage() {
  return (
    <section className="status-page" role="alert">
      <h1>Not authorized</h1>
      <p>Your account role does not have permission to view this page.</p>
      <Link to="/" className="btn-secondary">
        Back to Warehouse Map
      </Link>
    </section>
  );
}
