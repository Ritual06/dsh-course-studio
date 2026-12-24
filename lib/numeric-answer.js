// 测验草稿和交卷共用。容许全角输入、规范千分位、简单分数以及常见物理/计算机单位后缀，
// 同时拒绝把“1,2”或“1..2”这类畸形格式误读成合法数字。

const TRAILING_UNIT_RE = /\s*(?:毫秒|微秒|纳秒|分钟|小时|秒钟|秒|字节|像素|比特|档位|档|度|倍|次|个|帧|页|级|行|列|层|路|核|块|条|项|分|元|%|‰|ms|us|μs|µs|ns|min|hr|hrs|h|s|ghz|mhz|khz|hz|tib|gib|mib|kib|tb|gb|mb|kb|bytes?|bits?|b|gbps|mbps|kbps|bps|px|ev|db|dpi|fps)$/i;

function parsePlainNumber(text) {
  if (!/^[+-]?(?:(?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/.test(text)) return null;
  const value = Number(text.replaceAll(',', ''));
  return Number.isFinite(value) ? value : null;
}

export function parseNumericAnswer(raw) {
  if (typeof raw === 'number') return Number.isFinite(raw) ? raw : null;
  if (typeof raw !== 'string') return null;
  let text = raw
    .trim()
    .replace(/[０-９＋－．，％Ｅｅ／]/g, (c) => c.normalize('NFKC'))
    .replace(/^[−–—]/, '-')
    .replace(/\s+/g, ' ');
  if (!text) return null;

  // 允许剥离 1–2 层常见单位后缀（例如 "10ms"、"4 ms"、"10 毫秒"、"80%"、"1,200 KB"、"255 级"）。
  for (let i = 0; i < 2; i++) {
    const stripped = text.replace(TRAILING_UNIT_RE, '').trim();
    if (stripped === text) break;
    text = stripped;
  }
  if (!text) return null;

  // 支持简单分数，如 "1/2"、"-3/4"
  const fracMatch = /^([+-]?(?:\d+(?:\.\d+)?|\.\d+))\s*\/\s*([+-]?(?:\d+(?:\.\d+)?|\.\d+))$/.exec(text);
  if (fracMatch) {
    const num = Number(fracMatch[1]);
    const den = Number(fracMatch[2]);
    if (!Number.isFinite(num) || !Number.isFinite(den) || den === 0) return null;
    const value = num / den;
    return Number.isFinite(value) ? value : null;
  }

  return parsePlainNumber(text);
}

/** 识别学员明确表示「不会 / 跳过」的作答，便于系统记录为待补测而非报格式错误。 */
export function isExplicitUnknownAnswer(raw) {
  if (typeof raw !== 'string') return false;
  const text = raw.trim().replace(/[？?！!。.\s]+/g, '');
  return /^(?:不会|不知道|不懂|跳过|放弃|暂无|没思路|不会做|不清楚)$/i.test(text);
}
