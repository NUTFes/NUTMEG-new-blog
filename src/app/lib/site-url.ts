export function resolveSiteUrl(headers: Pick<Headers, 'get'>): URL | undefined {
  const host = headers.get('host');
  if (!host || /[\s/?#@\\,%]/.test(host)) return undefined;

  const protocol = headers.get('x-forwarded-proto') === 'http' ? 'http' : 'https';
  try {
    return new URL(`${protocol}://${host}`);
  } catch {
    return undefined;
  }
}
