// Ad blocker for the SoundCloud window. Bundled by adblock.ts; rules.bin holds the filter lists.
const { FiltersEngine, Request } = require('@ghostery/adblocker');
const LOGIN = /^https:\/\/(accounts\.(google|youtube)\.|appleid\.apple\.com|(www|m)\.facebook\.com)/;
exports.load = bytes => {
  const engine = FiltersEngine.deserialize(new Uint8Array(bytes));
  // true = block. Pages themselves and everything a login page loads always pass.
  return d => {
    if (d.resourceType == 'mainFrame' || LOGIN.test(d.url) || LOGIN.test(d.referrer || '')) return false;
    try { return engine.match(Request.fromRawDetails({ url: d.url, type: d.resourceType || 'other', sourceUrl: d.referrer || 'https://soundcloud.com/' })).match } catch { return false }
  };
};
