// Which addresses the SoundCloud window may open, and where covers may come from.
// accounts.google.<country> and accounts.youtube.com are stations of Google's own login
const LOGIN = ['accounts.youtube.com', 'appleid.apple.com', 'www.facebook.com', 'm.facebook.com'],
  GOOGLE = /^accounts\.google\.(com|[a-z]{2}|co\.[a-z]{2}|com\.[a-z]{2})$/;
const parse = u => {
  try {
    const x = new URL(u);
    return x.protocol == 'https:' && !x.username && !x.port ? x : null;
  } catch {
    return null;
  }
};
exports.page = u => {
  const h = parse(u)?.hostname;
  return !!h && (h == 'soundcloud.com' || h.endsWith('.soundcloud.com') || LOGIN.includes(h) || GOOGLE.test(h));
};
// login windows are opened empty first and then sent to the provider; that second step is checked by page()
exports.popup = u => u === '' || u === 'about:blank' || exports.page(u);
exports.cover = u => {
  const x = parse(u);
  return x && /^[a-z0-9-]+\.sndcdn\.com$/.test(x.hostname) ? x.href : null;
};
