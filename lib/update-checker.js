// 插件新版本检测模块：同时兼容 GitHub Releases 与主分支 package.json，
// 带内存缓存与超时保护，离线或接口受限时静默降级，绝不阻塞插件启动。

export const DEFAULT_REPO_OWNER = 'Ritual06';
export const DEFAULT_REPO_NAME = 'dsh-course-studio';
export const DEFAULT_REPO_URL = `https://github.com/${DEFAULT_REPO_OWNER}/${DEFAULT_REPO_NAME}`;
export const DEFAULT_CACHE_TTL_MS = 6 * 60 * 60 * 1000; // 6 小时

const sharedCache = { key: '', at: 0, value: null };

export function parseSemver(raw) {
  const cleaned = String(raw ?? '').trim().replace(/^v/i, '');
  const match = /^(\d+)\.(\d+)\.(\d+)(?:-([0-9A-Za-z.-]+))?(?:\+[0-9A-Za-z.-]+)?$/.exec(cleaned);
  if (!match) return null;
  return {
    major: Number(match[1]),
    minor: Number(match[2]),
    patch: Number(match[3]),
    pre: match[4] || '',
    normalized: `${Number(match[1])}.${Number(match[2])}.${Number(match[3])}${match[4] ? '-' + match[4] : ''}`,
  };
}

/** 比较语义化版本号：a > b 返回 1，a < b 返回 -1，相等返回 0，无效返回 null。 */
export function compareSemver(a, b) {
  const pa = parseSemver(a);
  const pb = parseSemver(b);
  if (!pa || !pb) return null;
  if (pa.major !== pb.major) return pa.major > pb.major ? 1 : -1;
  if (pa.minor !== pb.minor) return pa.minor > pb.minor ? 1 : -1;
  if (pa.patch !== pb.patch) return pa.patch > pb.patch ? 1 : -1;
  if (pa.pre === pb.pre) return 0;
  if (!pa.pre && pb.pre) return 1;
  if (pa.pre && !pb.pre) return -1;
  return pa.pre.localeCompare(pb.pre) > 0 ? 1 : -1;
}

async function fetchJsonWithTimeout(url, { fetchImpl, headers, timeoutMs }) {
  const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timer = controller ? setTimeout(() => controller.abort(), timeoutMs) : null;
  try {
    const res = await fetchImpl(url, {
      method: 'GET',
      headers,
      signal: controller ? controller.signal : undefined,
    });
    if (!res || !res.ok) return { ok: false, status: res?.status || 0, data: null };
    const data = await res.json();
    return { ok: true, status: res.status, data };
  } catch (error) {
    return { ok: false, status: 0, error: String(error?.message || error), data: null };
  } finally {
    if (timer) clearTimeout(timer);
  }
}

export async function checkForUpdates({
  currentVersion,
  owner = DEFAULT_REPO_OWNER,
  repo = DEFAULT_REPO_NAME,
  branch = 'master',
  force = false,
  cacheTtlMs = DEFAULT_CACHE_TTL_MS,
  timeoutMs = 5000,
  fetchImpl = globalThis.fetch,
  now = () => Date.now(),
  cache = sharedCache,
} = {}) {
  const curParsed = parseSemver(currentVersion);
  const normalizedCurrent = curParsed ? curParsed.normalized : String(currentVersion || '0.0.0').trim();
  const repoUrl = `https://github.com/${owner}/${repo}`;
  const cacheKey = `${owner}/${repo}@${branch}:${normalizedCurrent}`;

  if (!force && cache && cache.value && cache.key === cacheKey && (now() - cache.at) < cacheTtlMs) {
    return { ...cache.value, cached: true };
  }

  const checkedAt = new Date(now()).toISOString();
  if (typeof fetchImpl !== 'function') {
    return {
      ok: false,
      currentVersion: normalizedCurrent,
      latestVersion: null,
      hasUpdate: false,
      source: null,
      repoUrl,
      releaseUrl: repoUrl,
      releaseName: '',
      releaseNotes: '',
      publishedAt: null,
      checkedAt,
      cached: false,
      error: '当前运行环境不支持网络请求（fetch 不可用）。',
    };
  }

  const headers = {
    Accept: 'application/vnd.github+json',
    'User-Agent': `dsh-course-studio/${normalizedCurrent}`,
  };
  const releaseApiUrl = `https://api.github.com/repos/${owner}/${repo}/releases/latest`;
  const rawPkgUrl = `https://raw.githubusercontent.com/${owner}/${repo}/${branch}/package.json`;

  const [releaseRes, pkgRes] = await Promise.all([
    fetchJsonWithTimeout(releaseApiUrl, { fetchImpl, headers, timeoutMs }),
    fetchJsonWithTimeout(rawPkgUrl, { fetchImpl, headers: { 'User-Agent': headers['User-Agent'] }, timeoutMs }),
  ]);

  const candidates = [];
  if (releaseRes.ok && releaseRes.data && typeof releaseRes.data === 'object') {
    const parsed = parseSemver(releaseRes.data.tag_name || releaseRes.data.name);
    if (parsed) {
      candidates.push({
        version: parsed.normalized,
        source: 'github-release',
        releaseUrl: typeof releaseRes.data.html_url === 'string' ? releaseRes.data.html_url : repoUrl,
        releaseName: String(releaseRes.data.name || releaseRes.data.tag_name || '').trim().slice(0, 120),
        releaseNotes: String(releaseRes.data.body || '').trim().slice(0, 1200),
        publishedAt: typeof releaseRes.data.published_at === 'string' ? releaseRes.data.published_at : null,
      });
    }
  }
  if (pkgRes.ok && pkgRes.data && typeof pkgRes.data === 'object') {
    const parsed = parseSemver(pkgRes.data.version);
    if (parsed) {
      candidates.push({
        version: parsed.normalized,
        source: 'github-package',
        releaseUrl: repoUrl,
        releaseName: `v${parsed.normalized}`,
        releaseNotes: '',
        publishedAt: null,
      });
    }
  }

  if (!candidates.length) {
    return {
      ok: false,
      currentVersion: normalizedCurrent,
      latestVersion: null,
      hasUpdate: false,
      source: null,
      repoUrl,
      releaseUrl: repoUrl,
      releaseName: '',
      releaseNotes: '',
      publishedAt: null,
      checkedAt,
      cached: false,
      error: '暂时无法连接到 GitHub 检查更新（网络不可用或超时），请稍后重试。',
    };
  }

  // 选取版本号最高的来源；版本相同时优先 GitHub Release（含更新日志与直达链接）。
  candidates.sort((x, y) => {
    const cmp = compareSemver(y.version, x.version) || 0;
    if (cmp !== 0) return cmp;
    if (x.source === 'github-release' && y.source !== 'github-release') return -1;
    if (y.source === 'github-release' && x.source !== 'github-release') return 1;
    return 0;
  });
  const best = candidates[0];
  const cmp = compareSemver(best.version, normalizedCurrent);
  const result = {
    ok: true,
    currentVersion: normalizedCurrent,
    latestVersion: best.version,
    hasUpdate: cmp === 1,
    source: best.source,
    repoUrl,
    releaseUrl: best.releaseUrl,
    releaseName: best.releaseName,
    releaseNotes: best.releaseNotes,
    publishedAt: best.publishedAt,
    checkedAt,
    cached: false,
    error: null,
  };

  if (cache) {
    cache.key = cacheKey;
    cache.at = now();
    cache.value = result;
  }
  return result;
}
