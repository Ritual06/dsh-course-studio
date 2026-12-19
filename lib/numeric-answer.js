// 测验草稿和交卷共用。容许全角输入和规范千分位，拒绝把“1,2”误读成 12。
export function parseNumericAnswer(raw) {
  if (typeof raw === 'number') return Number.isFinite(raw) ? raw : null;
  if (typeof raw !== 'string') return null;
  const text = raw.trim().replace(/[０-９＋－．，％Ｅｅ]/g, c => c.normalize('NFKC'))
    .replace(/^−/, '-').replace(/\s*[档%度]$/, '');
  if (!/^[+-]?(?:(?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/.test(text)) return null;
  const value = Number(text.replaceAll(',', ''));
  return Number.isFinite(value) ? value : null;
}
