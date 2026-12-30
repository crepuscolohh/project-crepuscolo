// Taking the tracking out of links. The rules are the native Crepuscolo's
// (crates/rencord/src/plugins/clear_urls.rs): a parameter, or a parameter@site.
(function (share) {
  'use strict';

  const rule = text => {
    const [param, site] = text.split('@');
    const prefix = param.endsWith('*');
    return { name: prefix ? param.slice(0, -1) : param, prefix, site };
  };
  const RULES = [
    // Generic campaign / click trackers
    'utm_*', 'fbclid', 'gclid', 'gclsrc', 'dclid', 'gbraid', 'wbraid', 'msclkid', 'yclid',
    'mc_cid', 'mc_eid', '_openstat', 'igshid', 'igsh', 'mkt_tok', 'trk', 'trkCampaign',
    'sc_campaign', '_hsenc', '_hsmi', '__hssc', '__hstc', '__hsfp', 'hsCtaTracking',
    'oly_anon_id', 'oly_enc_id', 'vero_id', 'vero_conv', 'wickedid', 'rb_clickid', 's_cid',
    '_ga', '_gl', 'ga_*', 'ttclid', 'twclid', 'li_fat_id', 'srsltid', '_branch_match_id',
    '_branch_referrer',
    // YouTube / Spotify share ids
    'si@youtube.com', 'si@youtu.be', 'si@open.spotify.com', 'feature@youtube.com',
    'pp@youtube.com', 'context@open.spotify.com',
    // Twitter / X
    's@twitter.com', 't@twitter.com', 's@x.com', 't@x.com', 'ref_src@twitter.com',
    'ref_url@twitter.com', 'ref_src@x.com', 'ref_url@x.com',
    // Reddit
    'share_id@reddit.com', 'rdt@reddit.com', 'ref_source@reddit.com',
    // Amazon
    'pd_rd_*@amazon.*', 'pf_rd_*@amazon.*', 'ref@amazon.*', 'ref_@amazon.*', '_encoding@amazon.*',
    'psc@amazon.*', 'content-id@amazon.*', 'crid@amazon.*', 'sprefix@amazon.*', 'dib@amazon.*',
    'dib_tag@amazon.*', 'qid@amazon.*', 'sr@amazon.*', 'th@amazon.*', 'linkCode@amazon.*',
    // AliExpress
    'spm@aliexpress.com', 'scm@aliexpress.com', 'algo_*@aliexpress.com', 'aff_*@aliexpress.com',
    // Google search result links
    'ved@google.*', 'ei@google.*', 'sca_esv@google.*', 'sxsrf@google.*', 'gs_lcrp@google.*',
    'sourceid@google.*', 'aqs@google.*', 'uact@google.*', 'oq@google.*',
    // TikTok / Facebook / Instagram / LinkedIn
    '_r@tiktok.com', '_t@tiktok.com', 'is_from_webapp@tiktok.com', 'sender_device@tiktok.com',
    'tt_medium@tiktok.com', 'tt_content@tiktok.com', 'mibextid@facebook.com', 'rdid@facebook.com',
    'sfnsn@facebook.com', 'trackingId@linkedin.com', 'refId@linkedin.com', 'lipi@linkedin.com',
    'rcm@linkedin.com',
    // News sites
    'smid@nytimes.com', 'smtyp@nytimes.com',
  ].map(rule);

  function onSite(host, site) {
    if (site.endsWith('.*')) {
      const name = site.slice(0, -2);
      return host.startsWith(`${name}.`) || host.includes(`.${name}.`);
    }
    return host === site || host.endsWith(`.${site}`);
  }

  function tracked(host, segment, rules) {
    let name = segment.split('=')[0].replace(/\+/g, ' ');
    try { name = decodeURIComponent(name); } catch { /* as written, then */ }
    return rules.some(r => (r.prefix ? name.startsWith(r.name) : name === r.name) && (!r.site || onSite(host, r.site)));
  }

  function cleanUrl(raw, rules) {
    let host;
    try { host = new URL(raw).hostname.replace(/^www\./, ''); } catch { return raw; }
    // Cut up by hand: what stays keeps its exact spelling, which signed links need.
    const [, before, query, hash] = /^([^?#]*)(?:\?([^#]*))?(#.*)?$/s.exec(raw);
    const all = query === undefined ? [] : query.split('&');
    const kept = all.filter(s => !tracked(host, s, rules));
    const start = onSite(host, 'amazon.*') ? before.replace(/\/ref=[^/]*$/, '') : before;
    if (kept.length === all.length && start === before) return raw;
    return start + (kept.some(Boolean) ? `?${kept.join('&')}` : '') + (hash ?? '');
  }

  /** `text` with every link in it cleaned and the rest untouched; `more` are rules of the person's own, one a line. */
  share.cleanText = (text, more = '') => {
    const own = more.split('\n').map(l => l.trim()).filter(l => /^[^@\s]+(@[^@\s]+)?$/.test(l)).map(rule);
    const rules = own.length ? [...RULES, ...own] : RULES;
    return text.replace(/https?:\/\/[^\s<>]+/g, found => {
      let end = found.length;
      while (end > 0) {
        const c = found[end - 1];
        const open = found.slice(0, end).split('(').length, closed = found.slice(0, end).split(')').length;
        if (/[.,;:!?'"*_~|\]]/.test(c) || (c === ')' && closed > open)) end--;
        else break;
      }
      return cleanUrl(found.slice(0, end), rules) + found.slice(end);
    });
  };

  if (typeof module !== 'undefined') module.exports = { cleanText: share.cleanText };
})(globalThis.crepuscolo ??= {});
