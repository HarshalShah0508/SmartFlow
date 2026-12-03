// Result shape: { status: 'success' | 'duplicate' | 'invalid' | 'error', leadId?, errors?, message? }
export async function submitEnquiry(payload, { url, timeoutMs = 20000, fetchImpl = fetch } = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetchImpl(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });
    let data = null;
    try {
      data = await res.json();
    } catch {
      /* non-JSON body */
    }
    if (res.status === 201 && data?.success) return { status: 'success', leadId: data.lead_id };
    if (res.status === 200 && data?.duplicate) return { status: 'duplicate', leadId: data.lead_id };
    if (res.status === 400 && Array.isArray(data?.errors)) return { status: 'invalid', errors: data.errors };
    if (res.status === 429) return { status: 'error', message: 'Too many requests. Please wait a few minutes and try again.' };
    return { status: 'error', message: 'The server could not process your enquiry. Please try again shortly.' };
  } catch (err) {
    const timedOut = err?.name === 'AbortError';
    return {
      status: 'error',
      message: timedOut
        ? 'The request took too long. Please try again.'
        : 'Could not reach the server. Check your connection and try again.',
    };
  } finally {
    clearTimeout(timer);
  }
}
