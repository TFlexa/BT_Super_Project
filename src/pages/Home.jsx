import React from "react";
import { Link } from "react-router-dom";

export default function Home() {
  return (
    <div className="homeWrap">
      <div className="homeCard">
        <h1>Gerador de Torneios</h1>
        <p>Escolha a modalidade.</p>

        <div className="homeGrid">
          <Link className="homeOption" to="/super8">
            <div className="badge">Super 8</div>
            <h2>Super 8 (8 atletas)</h2>
            <p>14 partidas, PDF A4.</p>
          </Link>

          <Link className="homeOption" to="/super12">
            <div className="badge">Super 12</div>
            <h2>Super 12 (12 atletas)</h2>
            <p>33 partidas, mesmo modelo + PDF multi-página.</p>
          </Link>
        </div>

        <div className="homeFoot">
          © Todos os direitos reservados para <b>Thiago Flexa</b>
        </div>
      </div>
    </div>
  );
}
