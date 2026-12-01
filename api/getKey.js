async function getKey() {
  const url = process.env.KEYGEN_URL;
  const token = process.env.KEYGEN_TOKEN;
  if (!url || !token) throw new Error('Key service is not configured.');

  const response = await fetch(url, {
    headers: {
      Accept: 'application/json',
      Authorization: `Bearer ${token}`,
    },
  });
  if (!response.ok) throw new Error(`Key service request failed (${response.status}).`);

  const payload = await response.json();
  const key = payload?.key || payload?.apiKey || payload?.data?.key || payload?.data?.apiKey;
  if (typeof key !== 'string' || !key.trim()) throw new Error('Key service returned no AI key.');
  return key.trim();
}

module.exports = { getKey };
