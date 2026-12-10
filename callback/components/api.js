async function send(url, options) {
  let res;
  try { res = await fetch(url, options); } catch { throw new Error('Could not reach the app. Check that it is still running.'); }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Something broke. Try again.');
  return data;
}

export const askAI = (action, body) => send('/api/ai', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ action, ...body }),
});

export const readFile = (file) => {
  const form = new FormData();
  form.append('file', file);
  return send('/api/extract', { method: 'POST', body: form });
};

export const getStatus = () => send('/api/status');
