// Ad blocker for the SoundCloud window. ads.txt holds one address per line: a request to it, or to anything below it, is not sent.
const LOGIN = /^https:\/\/(accounts\.(google|youtube)\.|appleid\.apple\.com|(www|m)\.facebook\.com)/;
// SoundCloud's own robot check: the login needs it, although the lists name it
const NEEDED = ['dwt.soundcloud.com'];
// trackers that the lists name by more than their address, so ads.txt does not hold them
const TRACKERS = ['google-analytics.com', 'quantserve.com', 'adservice.google.com', 'sentry-cdn.com'];
const TRACKER_PAGES = [/^www\.google\.[a-z.]+\/pagead\//, /^connect\.facebook\.net\/.*\/fbevents\.js$/];

exports.load = text => {
  const blocked = new Set([...TRACKERS, ...text.split(/\r?\n/).filter(line => line && !line.startsWith('#'))]);

  // for a.b.example.com look at a.b.example.com, b.example.com and example.com
  const isListed = host => {
    if (NEEDED.includes(host)) return false;
    for (let name = host; name.includes('.'); name = name.slice(name.indexOf('.') + 1)) if (blocked.has(name)) return true;
    return false;
  };

  // true = block. Pages themselves and everything a login page loads always pass.
  return request => {
    if (request.resourceType == 'mainFrame' || LOGIN.test(request.url) || LOGIN.test(request.referrer || '')) return false;
    let url;
    try {
      url = new URL(request.url);
    } catch {
      return false;
    }
    if (!/^(https?|wss?):$/.test(url.protocol)) return false;
    const isSoundCloud = url.hostname == 'soundcloud.com' || url.hostname.endsWith('.soundcloud.com');
    if (isSoundCloud && (url.pathname.startsWith('/audio-ads') || request.resourceType == 'ping')) return true;
    return isListed(url.hostname) || TRACKER_PAGES.some(page => page.test(url.hostname + url.pathname));
  };
};
