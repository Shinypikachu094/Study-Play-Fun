let cachedKey = '';
let cachedExpiresAt = 0;

function keyServiceError(payload, fallback) {
  const error = new Error(payload?.error?.message || fallback);
  error.fix = payload?.error?.fix || 'Check KEYGEN_URL and KEYGEN_TOKEN in the server environment.';
  return error;
}

async function getKey(forceRefresh = false) {
  if (!forceRefresh && cachedKey && Date.now() < cachedExpiresAt) return cachedKey;

  // The deployed Vercel function can use a server-only OpenAI key directly.
  // This keeps the key out of the browser and avoids requiring a separate key service.
  const directKey = process.env.OPENAI_API_KEY;
  if (directKey && directKey !== 'paste-here') return directKey.trim();

  const baseUrl = process.env.KEYGEN_URL;
  const token = process.env.KEYGEN_TOKEN;
  if (!baseUrl || !token || baseUrl === 'paste-here' || token === 'paste-here') {
    throw keyServiceError(null, 'MindDo is not configured yet.');
  }

  const url = `${baseUrl.replace(/\/+$/, '')}/api/lookup-key`;
  let response;
  try {
    response = await fetch(url, {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        Authorization: `Bearer ${token}`,
      },
    });
  } catch {
    throw keyServiceError(null, 'MindDo could not be reached.');
  }

  let payload = null;
  try { payload = await response.json(); } catch { /* handled below */ }
  if (!response.ok) throw keyServiceError(payload, `MindDo returned an error (${response.status}).`);

  const key = payload?.apiKey;
  const expiresAt = Date.parse(payload?.expiresAt);
  if (typeof key !== 'string' || !key.trim() || !Number.isFinite(expiresAt)) {
    throw keyServiceError(payload, 'MindDo returned an incomplete key response.');
  }

  cachedKey = key.trim();
  cachedExpiresAt = expiresAt;
  return cachedKey;
}

function invalidateKey() {
  cachedKey = '';
  cachedExpiresAt = 0;
}

module.exports = { getKey, invalidateKey };
