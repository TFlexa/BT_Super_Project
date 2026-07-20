import React, { useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import PrintSheet from "../components/PrintSheet.jsx";
import { findDuplicate, normalizeGroup, shuffle } from "../utils/common.js";
import { generatePdfFromRef } from "../utils/pdf.js";

/* =======================
   SUPER 8 (8 atletas)
======================= */

export default function Super8() {
  const nPlayers = 8;

  const [groupNumber, setGroupNumber] = useState(1);
  const [names, setNames] = useState(() => Array.from({ length: nPlayers }, () => ""));
  const [msg, setMsg] = useState("");
  const [matches, setMatches] = useState(null);
  const printRef = useRef(null);

  // NOVO: título e logo configuráveis
  const [challengeTitle, setChallengeTitle] = useState("DESAFIO");
  const [logoSrc, setLogoSrc] = useState("/image/LogoOficial.png");

  const group2d = useMemo(() => normalizeGroup(groupNumber), [groupNumber]);

  function setName(i, v) {
    const next = [...names];
    next[i] = v;
    setNames(next);
  }

  function handleLogoFile(e) {
    const file = e.target.files?.[0];
    if (!file) return;

    // DataURL (base64) para não dar CORS no html2canvas
    const reader = new FileReader();
    reader.onload = () => setLogoSrc(String(reader.result));
    reader.readAsDataURL(file);
  }

  function resetLogo() {
    setLogoSrc("/image/Logo1.png");
  }

  function fillExample() {
    setGroupNumber(1);
    setNames(Array.from({ length: nPlayers }, (_, i) => `Atleta ${String(i + 1).padStart(2, "0")}`));
    setChallengeTitle("DESAFIO SENSES");
    setLogoSrc("/image/Logo1.png");
    setMsg("");
    setMatches(null);
  }

  function clearAll() {
    setGroupNumber(1);
    setNames(Array.from({ length: nPlayers }, () => ""));
    setChallengeTitle("DESAFIO SENSES");
    setLogoSrc("/image/Logo1.png");
    setMsg("");
    setMatches(null);
  }

  function validate() {
    if (!groupNumber || Number(groupNumber) <= 0) return "Informe o número do grupo.";
    if (names.some((x) => !x.trim())) return "Preencha todos os 8 atletas.";
    const dup = findDuplicate(names.map((x) => x.trim()));
    if (dup) return `Nome repetido: "${dup}".`;
    return null;
  }

  function handleDraw() {
    setMsg("");
    const err = validate();
    if (err) {
      setMsg(err);
      return;
    }

    const idx = [...Array(nPlayers).keys()];
    shuffle(idx);
    const shuffledNames = idx.map((i) => names[i].trim());

    // gera jogos
    const rounds = buildRoundsRoundRobin(nPlayers);
    const built = buildMatchesFromRounds(rounds, nPlayers);
    if (!built) {
      setMsg("Não consegui montar uma tabela válida. Tente Sortear novamente.");
      return;
    }

    const ordered = balanceMatchOrder(built.matches, nPlayers);

    setNames(shuffledNames);
    setMatches(ordered);
  }

  async function handlePdf() {
    setMsg("");
    if (!matches) {
      setMsg("Primeiro clique em Sortear.");
      return;
    }
    await generatePdfFromRef(printRef, `tabela-super8-grupo-${group2d}.pdf`);
  }

  return (
    <div className="app">
      <header className="topbar">
        <div className="topbar-inner">
          <div className="inputs">
            <div className="rowBetween">
              <div>
                <h1>Super 8 — Gerador + PDF</h1>
                <p>Preencha os 8 atletas e clique em <b>Sortear</b>.</p>
              </div>
              <Link className="btn secondary" to="/">
                Voltar
              </Link>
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

              {/* NOVO: Nome do desafio */}
              <div className="field" style={{ gridColumn: "span 3" }}>
                <label>Nome do Desafio</label>
                <input
                  value={challengeTitle}
                  onChange={(e) => setChallengeTitle(e.target.value)}
                  placeholder="Ex: DESAFIO SENSES"
                />
              </div>

              {/* NOVO: Logo (upload) */}
              <div className="field" style={{ gridColumn: "span 4" }}>
                <label>Logo (imagem)</label>
                <input type="file" accept="image/*" onChange={handleLogoFile} />
                <div style={{ display: "flex", gap: 10, marginTop: 8, alignItems: "center" }}>
                  <button type="button" className="btn secondary" onClick={resetLogo}>
                    Voltar logo padrão
                  </button>

                  <div
                    style={{
                      width: 90,
                      height: 44,
                      background: "#0f1117",
                      borderRadius: 10,
                      border: "1px solid #2a2f3c",
                      overflow: "hidden",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    <img
                      src={logoSrc}
                      alt="preview"
                      style={{ width: "100%", height: "100%", objectFit: "contain" }}
                    />
                  </div>
                </div>
              </div>

              {names.map((v, i) => (
                <div className="field" key={i}>
                  <label>{`Atleta ${i + 1}`}</label>
                  <input value={v} onChange={(e) => setName(i, e.target.value)} placeholder="Nome" />
                </div>
              ))}
            </div>

            <div className="actions">
              <button className="btn secondary" onClick={fillExample}>
                Preencher Exemplo
              </button>
              <button className="btn primary" onClick={handleDraw}>
                Sortear
              </button>
              <button className="btn danger" onClick={clearAll}>
                Limpar tudo
              </button>
              <button className="btn pdf" onClick={handlePdf}>
                Gerar PDF
              </button>
            </div>

            <p className="msg">{msg}</p>
          </div>

          <div className="hintbox">
            <div className="hint">
              <b>Total:</b> 14 jogos
              <ul>
                <li>Duplas não repetem</li>
                <li>Confrontos não repetem</li>
                <li>Enfrentamentos equilibrados</li>
              </ul>
            </div>
          </div>
        </div>
      </header>

      <main className="preview-wrap">
        <div ref={printRef}>
          <PrintSheet
            group2d={group2d}
            names={names}
            matches={matches}
            modeTitle="SUPER 8"
            gamesPerPlayer={8 - 1}
            challengeTitle={challengeTitle}
            logoSrc={logoSrc}
          />
        </div>

        <footer className="footerSite">
          © Todos os direitos reservados para <b>Thiago Flexa</b>
        </footer>
      </main>
    </div>
  );
}

/* ======== GERADOR BASE (mesmo do anterior) ======== */

function buildRoundsRoundRobin(n) {
  const players = [...Array(n).keys()];
  const fixed = players[n - 1];
  let rot = players.slice(0, n - 1);
  const rounds = [];

  for (let r = 0; r < n - 1; r++) {
    const pairs = [];
    const left = [fixed, ...rot.slice(0, (n - 1) / 2)];
    const right = rot.slice((n - 1) / 2).reverse();
    for (let i = 0; i < n / 2; i++) pairs.push([left[i], right[i]]);
    rounds.push(pairs);
    rot = [rot[rot.length - 1], ...rot.slice(0, rot.length - 1)];
  }
  return rounds;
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
function applyOppCounts(A, B, opp, delta) {
  for (const a of A)
    for (const b of B) {
      opp[a][b] += delta;
      opp[b][a] += delta;
    }
}

function opponentPenaltyForMatch(A, B, opp) {
  const TARGET = 2;
  const CAP = 3;
  let penalty = 0;

  for (const a of A)
    for (const b of B) {
      const cur = opp[a][b];
      const next = cur + 1;
      if (next > CAP) {
        penalty += 1_000_000;
        continue;
      }
      const before = (cur - TARGET) * (cur - TARGET);
      const after = (next - TARGET) * (next - TARGET);
      penalty += after - before;
      if (cur === 0) penalty -= 2;
    }
  return penalty;
}

function buildMatchesFromRounds(rounds, nPlayers) {
  const usedMatch = new Set();
  const opp = Array.from({ length: nPlayers }, () => Array(nPlayers).fill(0));
  const all = [];

  const triesPerRound = 200;

  for (const pairs of rounds) {
    let best = null;
    let bestScore = Infinity;

    for (let t = 0; t < triesPerRound; t++) {
      const temp = pairs.map((p) => p.slice());
      shuffle(temp);

      const remaining = temp.slice();
      const localMatches = [];
      const localKeys = [];
      let ok = true;

      while (remaining.length) {
        const A = remaining.pop();
        let bestJ = -1;
        let bestP = Infinity;

        for (let j = 0; j < remaining.length; j++) {
          const B = remaining[j];
          const k = matchKey(A, B);
          if (usedMatch.has(k)) continue;
          const pen = opponentPenaltyForMatch(A, B, opp);
          if (pen < bestP) {
            bestP = pen;
            bestJ = j;
          }
        }

        if (bestJ === -1) {
          ok = false;
          break;
        }
        const B = remaining.splice(bestJ, 1)[0];
        localMatches.push([A, B]);
        localKeys.push(matchKey(A, B));
      }

      if (!ok) continue;

      let score = 0;
      for (const [A, B] of localMatches) score += opponentPenaltyForMatch(A, B, opp);

      if (score < bestScore) {
        bestScore = score;
        best = { localMatches, localKeys };
      }
    }

    if (!best) return null;

    for (const k of best.localKeys) usedMatch.add(k);
    for (const [A, B] of best.localMatches) applyOppCounts(A, B, opp, +1);
    all.push(...best.localMatches);
  }

  return { matches: all };
}

/* ----- ordem para reduzir jogos seguidos ----- */

function playersOfMatch(m) {
  const [A, B] = m;
  return [A[0], A[1], B[0], B[1]];
}

function analyzeOrder(order, n) {
  const streak = Array(n).fill(0);
  const maxStreak = Array(n).fill(0);
  const b2b = Array(n).fill(0);
  let last = new Set();

  for (const m of order) {
    const now = new Set(playersOfMatch(m));
    for (let p = 0; p < n; p++) {
      if (now.has(p)) {
        if (last.has(p)) {
          streak[p] += 1;
          b2b[p] += 1;
        } else streak[p] = 1;
        maxStreak[p] = Math.max(maxStreak[p], streak[p]);
      } else streak[p] = 0;
    }
    last = now;
  }

  return {
    overallMaxStreak: Math.max(...maxStreak),
    totalB2B: b2b.reduce((s, x) => s + x, 0),
    imbalance: Math.max(...b2b) - Math.min(...b2b),
  };
}

function balanceMatchOrder(matches, n) {
  let best = null;
  let bestScore = Infinity;

  for (let t = 0; t < 700; t++) {
    const rem = matches.slice();
    shuffle(rem);

    const order = [];
    const streak = Array(n).fill(0);
    const b2b = Array(n).fill(0);
    let last = new Set();

    while (rem.length) {
      let pick = 0;
      let bestInc = Infinity;

      for (let i = 0; i < rem.length; i++) {
        const m = rem[i];
        const ps = playersOfMatch(m);
        let inc = 0;

        for (const p of ps) {
          if (last.has(p) && streak[p] >= 2) inc += 1_000_000; // evita 3 seguidas
        }
        for (const p of ps) {
          if (last.has(p)) inc += 30 + b2b[p] * 2;
        }

        let overlap = 0;
        for (const p of ps) if (last.has(p)) overlap++;
        if (overlap >= 3) inc += 90;

        if (inc < bestInc) {
          bestInc = inc;
          pick = i;
        }
      }

      const chosen = rem.splice(pick, 1)[0];
      order.push(chosen);

      const now = new Set(playersOfMatch(chosen));
      for (let p = 0; p < n; p++) {
        if (now.has(p)) {
          if (last.has(p)) {
            streak[p] += 1;
            b2b[p] += 1;
          } else streak[p] = 1;
        } else streak[p] = 0;
      }
      last = now;
    }

    const st = analyzeOrder(order, n);
    const score = st.overallMaxStreak * 100000 + st.imbalance * 2000 + st.totalB2B * 30;

    if (score < bestScore) {
      bestScore = score;
      best = order;
      if (st.overallMaxStreak <= 2 && st.imbalance <= 1) break;
    }
  }

  return best || matches;
}
