import React, { useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import html2canvas from "html2canvas";
import jsPDF from "jspdf";

export default function Tournament({ mode, nPlayers }) {
  const [groupNumber, setGroupNumber] = useState(1);
  const [names, setNames] = useState(() => Array.from({ length: nPlayers }, () => ""));
  const [msg, setMsg] = useState("");
  const [matches, setMatches] = useState(null); // lista de partidas (cada partida = [[a,b],[c,d]])
  const printRef = useRef(null);

  const group2d = useMemo(() => normalizeGroup(groupNumber), [groupNumber]);

  const titleMain = "DESAFIO SENSES";
  const titleGames = `TABELA DE JOGOS - GRUPO ${group2d}`;
  const titleResult = `RESULTADO - GRUPO ${group2d}`;

  function setName(i, v) {
    const next = [...names];
    next[i] = v;
    setNames(next);
  }

  function fillExample() {
    const base = Array.from({ length: nPlayers }, (_, i) => `Atleta ${String(i + 1).padStart(2, "0")}`);
    setGroupNumber(1);
    setNames(base);
    setMsg("");
    setMatches(null);
  }

  function clearAll() {
    setGroupNumber(1);
    setNames(Array.from({ length: nPlayers }, () => ""));
    setMsg("");
    setMatches(null);
  }

  function validate() {
    if (!groupNumber || Number(groupNumber) <= 0) return "Informe o número do grupo.";
    if (names.some((x) => !x.trim())) return `Preencha todos os ${nPlayers} atletas.`;
    const dup = findDuplicate(names.map((x) => x.trim()));
    if (dup) return `Nome repetido: "${dup}". Use nomes únicos.`;
    return null;
  }

  function handleDraw() {
    setMsg("");
    const err = validate();
    if (err) {
      setMsg(err);
      return;
    }

    // embaralha índice para variar
    const idx = [...Array(nPlayers).keys()];
    shuffle(idx);
    const shuffledNames = idx.map((i) => names[i].trim());

    // gera partidas usando round-robin de duplas + balanceamento de confrontos
    const rounds = buildRoundsRoundRobin(nPlayers); // (nPlayers-1) rodadas de pares (duplas) sem repetir
    const built = buildMatchesFromRounds(rounds, nPlayers); // transforma pares em partidas 2v2 com equilíbrio
    if (!built) {
      setMsg("Não consegui montar uma tabela válida. Clique em Sortear novamente.");
      return;
    }

    // ordem final para reduzir jogos seguidos (sequencial)
    const ordered = balanceMatchOrder(built.matches, nPlayers);

    // reordena também os nomes de acordo com idx usado
    setMatches(ordered);
    setNames(shuffledNames); // importante: manter consistente com índices internos
  }

  async function handlePdf() {
    setMsg("");
    if (!matches) {
      setMsg("Primeiro clique em Sortear, depois gere o PDF.");
      return;
    }

    const el = printRef.current;
    if (!el) return;

    // render em canvas
    const canvas = await html2canvas(el, {
      scale: 2,
      useCORS: true,
      backgroundColor: "#ffffff",
    });

    // PDF A4 multi-página (se precisar)
    const pdf = new jsPDF("p", "mm", "a4");
    const pageW = 210;
    const pageH = 297;

    const imgData = canvas.toDataURL("image/png");
    const imgW = pageW;
    const imgH = (canvas.height * imgW) / canvas.width;

    if (imgH <= pageH) {
      pdf.addImage(imgData, "PNG", 0, 0, imgW, imgH);
    } else {
      // quebra em páginas
      const pxPerMm = canvas.width / pageW;
      const pagePxH = Math.floor(pageH * pxPerMm);

      let y = 0;
      let page = 0;

      while (y < canvas.height) {
        const slice = document.createElement("canvas");
        slice.width = canvas.width;
        slice.height = Math.min(pagePxH, canvas.height - y);

        const ctx = slice.getContext("2d");
        ctx.drawImage(canvas, 0, y, canvas.width, slice.height, 0, 0, canvas.width, slice.height);

        const sliceData = slice.toDataURL("image/png");
        if (page > 0) pdf.addPage();
        const sliceH_mm = (slice.height * imgW) / slice.width;
        pdf.addImage(sliceData, "PNG", 0, 0, imgW, sliceH_mm);

        y += slice.height;
        page++;
      }
    }

    pdf.save(`tabela-${mode}-grupo-${group2d}.pdf`);
  }

  return (
    <div className="app">
      <header className="topbar">
        <div className="topbar-inner">
          <div className="inputs">
            <div className="rowBetween">
              <div>
                <h1>{mode === "super8" ? "Super 8" : "Super 12"} — Gerador + PDF</h1>
                <p>Digite os atletas, informe o grupo e clique em <b>Sortear</b>.</p>
              </div>
              <Link className="btn secondary" to="/">Voltar</Link>
            </div>

            <div className="grid">
              <div className="field groupField">
                <label>Grupo (número)</label>
                <input
                  type="number"
                  min="1"
                  max="999"
                  value={groupNumber}
                  onChange={(e) => setGroupNumber(e.target.value)}
                />
              </div>

              {names.map((v, i) => (
                <div className="field" key={i}>
                  <label>{`Atleta ${i + 1}`}</label>
                  <input value={v} onChange={(e) => setName(i, e.target.value)} placeholder="Nome" />
                </div>
              ))}
            </div>

            <div className="actions">
              <button className="btn secondary" onClick={fillExample}>Preencher Exemplo</button>
              <button className="btn primary" onClick={handleDraw}>Sortear</button>
              <button className="btn danger" onClick={clearAll}>Limpar tudo</button>
              <button className="btn pdf" onClick={handlePdf}>Gerar PDF</button>
            </div>

            <p className="msg">{msg}</p>
          </div>

          <div className="hintbox">
            <div className="hint">
              <b>Regras:</b>
              <ul>
                <li>Duplas não repetem (round-robin)</li>
                <li>Confrontos time vs time não repetem</li>
                <li>Enfrentamentos equilibrados (≈2x por adversário)</li>
                <li>Ordem reduz jogos seguidos</li>
              </ul>
              <div style={{ marginTop: 10, color: "#a8adbd" }}>
                {mode === "super8" ? "Total: 14 jogos" : "Total: 33 jogos"}
              </div>
            </div>
          </div>
        </div>
      </header>

      <main className="preview-wrap">
        <div ref={printRef} className="page" id="printArea">
          <div className="headerPrint">
            <div className="logoBox left">
              <img src="/image/Logo1.png" alt="Logo" className="logoImg" />
            </div>

            <div className="titleBox">
              <div className="mainTitle">{titleMain}</div>
            </div>

            <div className="logoBox right">
              <img src="/image/Logo1.png" alt="Logo" className="logoImg" />
            </div>
          </div>

          <div className="panel">
            <div className="panelTitle" id="gamesTitle">{titleGames}</div>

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

                <tbody id="gamesBody">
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
            <div className="panelTitle" id="resultTitle">{titleResult}</div>

            <div className="resultWrap">
              <table className="resultTable">
                <colgroup>
                  <col className="r-num" />
                  <col className="r-name" />
                  <col className="r-line" />
                </colgroup>
                <tbody id="resultBody">
                  {names.map((nm, i) => (
                    <tr key={i}>
                      <td className="r-num">{i + 1}</td>
                      <td className="r-name">{nm}</td>
                      <td className="r-line">
                        <span className="pointsLine">____ + ____ + ____ + ____ + ____ + ____ + ____ = ____</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <footer className="footerSite">
          © Todos os direitos reservados para <b>Thiago Flexa</b>
        </footer>
      </main>
    </div>
  );
}

/* ------------------------------ Utils gerais ------------------------------ */

function normalizeGroup(v) {
  const n = parseInt(String(v ?? "").trim(), 10);
  if (!Number.isFinite(n) || n <= 0) return "01";
  return String(n).padStart(2, "0").slice(-2);
}

function findDuplicate(list) {
  const seen = new Set();
  for (const x of list) {
    const k = x.toLowerCase();
    if (seen.has(k)) return x;
    seen.add(k);
  }
  return null;
}

function shuffle(arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
}

/* ------------------------------ Gerador (duplas round-robin) ------------------------------ */
/**
 * Gera (N-1) rodadas de pares (duplas) sem repetir nenhum par.
 * Método "circle / round-robin" para N par.
 * Retorna: rounds = Array< Array<[a,b]> >, cada round tem N/2 pares.
 */
function buildRoundsRoundRobin(n) {
  const players = [...Array(n).keys()];
  // circle method: fixa o último, roda os demais
  const fixed = players[n - 1];
  let rot = players.slice(0, n - 1);

  const rounds = [];
  for (let r = 0; r < n - 1; r++) {
    const pairs = [];
    const left = [fixed, ...rot.slice(0, (n - 1) / 2)];
    const right = rot.slice((n - 1) / 2).reverse();

    for (let i = 0; i < n / 2; i++) {
      const a = left[i];
      const b = right[i];
      pairs.push([a, b]);
    }
    rounds.push(pairs);

    // rotate: move last to front
    rot = [rot[rot.length - 1], ...rot.slice(0, rot.length - 1)];
  }
  return rounds;
}

/**
 * A partir dos pares (duplas) de cada rodada, cria partidas 2v2:
 * - evita repetir confronto time vs time
 * - equilibra enfrentamentos (cada par de atletas como adversários ~2x)
 */
function buildMatchesFromRounds(rounds, nPlayers) {
  const usedMatch = new Set(); // teamA|teamB
  const oppCount = Array.from({ length: nPlayers }, () => Array(nPlayers).fill(0));
  const matchesAll = [];

  const triesPerRound = 200;

  for (const pairs of rounds) {
    // precisamos emparelhar pares em partidas (N/4 partidas por rodada)
    // vamos tentar várias vezes e escolher o melhor
    let best = null;
    let bestScore = Infinity;

    for (let t = 0; t < triesPerRound; t++) {
      const tempPairs = pairs.map((p) => p.slice());
      shuffle(tempPairs);

      const localMatches = [];
      const localUsed = [];

      const pairsLeft = tempPairs.slice();

      let ok = true;
      while (pairsLeft.length) {
        const a = pairsLeft.pop();
        // escolhe adversário que minimiza penalidade
        let bestJ = -1;
        let bestP = Infinity;

        for (let j = 0; j < pairsLeft.length; j++) {
          const b = pairsLeft[j];

          const key = matchKey(a, b);
          if (usedMatch.has(key)) continue;

          const pen = opponentPenaltyForMatch(a, b, oppCount);
          if (pen < bestP) {
            bestP = pen;
            bestJ = j;
          }
        }

        if (bestJ === -1) {
          ok = false;
          break;
        }

        const b = pairsLeft.splice(bestJ, 1)[0];
        localMatches.push([a, b]);
        localUsed.push(matchKey(a, b));
      }

      if (!ok) continue;

      // score do round: soma penalidades
      let score = 0;
      for (const [a, b] of localMatches) score += opponentPenaltyForMatch(a, b, oppCount);

      if (score < bestScore) {
        bestScore = score;
        best = { localMatches, localUsed };
      }
    }

    if (!best) return null;

    // aplica best round
    for (const k of best.localUsed) usedMatch.add(k);
    for (const [a, b] of best.localMatches) applyOppCounts(a, b, oppCount, +1);
    matchesAll.push(...best.localMatches);
  }

  return { matches: matchesAll };
}

function normalizeTeam(team) {
  const [a, b] = team;
  return a < b ? `${a}-${b}` : `${b}-${a}`;
}
function matchKey(teamA, teamB) {
  const t1 = normalizeTeam(teamA);
  const t2 = normalizeTeam(teamB);
  return t1 < t2 ? `${t1}|${t2}` : `${t2}|${t1}`;
}

function applyOppCounts(teamA, teamB, oppCount, delta) {
  for (const a of teamA) {
    for (const b of teamB) {
      oppCount[a][b] += delta;
      oppCount[b][a] += delta;
    }
  }
}

/**
 * Penalidade forte para manter “cada atleta enfrenta cada outro ≈ 2x”
 * (para N=8 e N=12 o target teórico é 2)
 */
function opponentPenaltyForMatch(teamA, teamB, oppCount) {
  const TARGET = 2;
  const CAP = 3;

  let penalty = 0;

  for (const a of teamA) {
    for (const b of teamB) {
      const cur = oppCount[a][b];
      const next = cur + 1;

      if (next > CAP) {
        penalty += 1_000_000;
        continue;
      }

      const before = (cur - TARGET) * (cur - TARGET);
      const after = (next - TARGET) * (next - TARGET);
      penalty += (after - before);

      if (cur === 0) penalty -= 2; // incentiva cobrir “0 confrontos”
    }
  }

  return penalty;
}

/* ------------------------------ Balanceamento da ORDEM (cansaço) ------------------------------ */

function playersOfMatch(match) {
  const [A, B] = match;
  return [A[0], A[1], B[0], B[1]];
}

function analyzeOrder(order, nPlayers) {
  const streak = Array(nPlayers).fill(0);
  const maxStreak = Array(nPlayers).fill(0);
  const b2b = Array(nPlayers).fill(0);
  let last = new Set();

  for (const m of order) {
    const now = new Set(playersOfMatch(m));
    for (let p = 0; p < nPlayers; p++) {
      if (now.has(p)) {
        if (last.has(p)) {
          streak[p] += 1;
          b2b[p] += 1;
        } else streak[p] = 1;
        maxStreak[p] = Math.max(maxStreak[p], streak[p]);
      } else {
        streak[p] = 0;
      }
    }
    last = now;
  }

  return {
    overallMaxStreak: Math.max(...maxStreak),
    b2b,
    imbalance: Math.max(...b2b) - Math.min(...b2b),
    totalB2B: b2b.reduce((s, x) => s + x, 0),
  };
}

function balanceMatchOrder(matches, nPlayers) {
  // tenta várias ordens e escolhe a melhor
  let best = null;
  let bestScore = Infinity;

  for (let t = 0; t < 700; t++) {
    const remaining = matches.slice();
    shuffle(remaining);

    const order = [];
    const streak = Array(nPlayers).fill(0);
    const b2b = Array(nPlayers).fill(0);
    let last = new Set();

    while (remaining.length) {
      let pick = 0;
      let bestInc = Infinity;

      for (let i = 0; i < remaining.length; i++) {
        const m = remaining[i];
        const ps = playersOfMatch(m);

        let inc = 0;

        // evita 3 seguidas
        for (const p of ps) {
          if (last.has(p) && streak[p] >= 2) inc += 1_000_000;
        }

        // penaliza back-to-back
        for (const p of ps) {
          if (last.has(p)) inc += 30 + b2b[p] * 2;
        }

        // se repetir 3+ pessoas do jogo anterior, penaliza
        let overlap = 0;
        for (const p of ps) if (last.has(p)) overlap++;
        if (overlap >= 3) inc += 90;

        if (inc < bestInc) {
          bestInc = inc;
          pick = i;
        }
      }

      const chosen = remaining.splice(pick, 1)[0];
      order.push(chosen);

      const now = new Set(playersOfMatch(chosen));
      for (let p = 0; p < nPlayers; p++) {
        if (now.has(p)) {
          if (last.has(p)) {
            streak[p] += 1;
            b2b[p] += 1;
          } else streak[p] = 1;
        } else streak[p] = 0;
      }
      last = now;
    }

    const st = analyzeOrder(order, nPlayers);
    const score = st.overallMaxStreak * 100000 + st.imbalance * 2000 + st.totalB2B * 30;

    if (score < bestScore) {
      bestScore = score;
      best = order;
      if (st.overallMaxStreak <= 2 && st.imbalance <= 1) break;
    }
  }

  return best || matches;
}
