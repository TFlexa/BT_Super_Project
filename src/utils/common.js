export function normalizeGroup(v){
  const n = parseInt(String(v ?? "").trim(), 10);
  if (!Number.isFinite(n) || n <= 0) return "01";
  return String(n).padStart(2, "0").slice(-2);
}

export function shuffle(arr){
  for (let i = arr.length - 1; i > 0; i--){
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
}

export function findDuplicate(list){
  const seen = new Set();
  for (const x of list){
    const k = x.toLowerCase();
    if (seen.has(k)) return x;
    seen.add(k);
  }
  return null;
}
