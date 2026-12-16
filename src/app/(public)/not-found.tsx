import Link from "next/link";

export default function NotFound() {
  return (
    <main id="contenu" className="v-in" style={{ minHeight: "100svh" }}>
      <div className="wrap">
        <h1 style={{ fontSize: "clamp(42px,6vw,98px)" }}>Page introuvable</h1>
        <p className="sub">Ce voyage n’existe pas ou n’est plus proposé.</p>
      </div>
      <div className="wrap">
        <Link className="btn" href="/#voyages">
          Voir tous les voyages
        </Link>
      </div>
    </main>
  );
}
