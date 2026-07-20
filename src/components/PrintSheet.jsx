import React, { useMemo } from "react";

export default function PrintSheet({
  group2d,
  names,
  matches,
  modeTitle,
  gamesPerPlayer,

  // NOVO
  challengeTitle,
  logoSrc,
}) {
  const titleMain = (challengeTitle && challengeTitle.trim()) || "DESAFIO";
  const titleGames = `TABELA DE JOGOS - GRUPO ${group2d}`;
  const titleResult = `RESULTADO - GRUPO ${group2d}`;

  const pointsText = useMemo(() => {
    const n = Math.max(1, Number(gamesPerPlayer || 7));
    const parts = Array.from({ length: n }, () => "____");
    return `${parts.join(" + ")} = ____`;
  }, [gamesPerPlayer]);

  const finalLogo = logoSrc || "/image/LogoOficial.png";

  return (
    <div
      className={`page ${modeTitle === "SUPER 12" ? "mode-super12" : "mode-super8"}`}
      id="printArea"
    >
      <div className="headerPrint">
        <div className="logoBox left">
          <img src={finalLogo} alt="Logo" className="logoImg" />
        </div>

        <div className="titleBox">
          <div className="mainTitle">{titleMain}</div>
          <div style={{ fontSize: 12, fontWeight: 800, color: "#111" }}>{modeTitle}</div>
        </div>

        <div className="logoBox right">
          <img src={finalLogo} alt="Logo" className="logoImg" />
        </div>
      </div>

      <div className="panel">
        <div className="panelTitle">{titleGames}</div>

        <div className="gamesTableWrap">
          <table className="gamesTable">
            <colgroup>
              <col className="c-num" />
              <col className="c-name" />
              <col className="c-name" />
              <col className="c-x" />
              <col className="c-name" />
              <col className="c-name" />
            </colgroup>
            <tbody>
              {matches ? (
                matches.map((m, i) => {
                  const [A, B] = m;
                  return (
                    <tr key={i}>
                      <td className="numCell">{i + 1}</td>
                      <td>{names[A[0]]}</td>
                      <td>{names[A[1]]}</td>
                      <td className="c-x">
                        <div className="scoreX">
                          <span className="scoreLine" />
                          <span className="x">X</span>
                          <span className="scoreLine" />
                        </div>
                      </td>
                      <td>{names[B[0]]}</td>
                      <td>{names[B[1]]}</td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={6} style={{ padding: 12, textAlign: "center", color: "#333" }}>
                    Clique em <b>Sortear</b> para gerar os jogos.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="panel">
        <div className="panelTitle">{titleResult}</div>

        <div className="resultWrap">
          <table className="resultTable">
            <colgroup>
              <col className="r-num" />
              <col className="r-name" />
              <col className="r-line" />
            </colgroup>
            <tbody>
              {names.map((nm, i) => (
                <tr key={i}>
                  <td className="r-num">{i + 1}</td>
                  <td className="r-name">{nm}</td>
                  <td className="r-line">
                    <span className="pointsLine">{pointsText}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
