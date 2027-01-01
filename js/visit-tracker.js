(function () {
  const pageKey = document.documentElement.getAttribute('data-track-page');
  if (!pageKey || !window.fetch) return;
  let tracked = false;

  function getVisitorKey() {
    const storageKey = 'yjc_visitor_key';
    try {
      const existing = window.localStorage.getItem(storageKey);
      if (existing) return existing;
      const value = window.crypto && typeof window.crypto.randomUUID === 'function'
        ? window.crypto.randomUUID()
        : 'visitor-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2);
      window.localStorage.setItem(storageKey, value);
      return value;
    } catch (_) {
      return null;
    }
  }

  function trackVisit() {
    if (tracked || !window.yjcAnalyticsAllowed?.()) return;
    tracked = true;

    const tags = {};
    const params = new URLSearchParams(location.search);
    if (pageKey === 'assessment' && location.pathname === '/leaders-hidden-ceiling.html'
        && !params.has('preview') && !params.has('practice') && window.crypto?.randomUUID
        && /^(linkedin|newsletter|email)$/i.test(params.get('utm_source') || '')) {
      tags.analyticsConsent = true;
      tags.source = params.get('utm_source');
      tags.campaign = params.get('utm_campaign');
      tags.content = params.get('utm_content');
      tags.landing = crypto.randomUUID();
      window.hcLandingId = tags.landing;
    }
    const payload = JSON.stringify({
      ...tags,
      pageKey,
      path: window.location.pathname,
      visitorKey: getVisitorKey(),
    });

    if (navigator.sendBeacon) {
      const blob = new Blob([payload], { type: 'application/json' });
      if (navigator.sendBeacon('/api/content?type=page-visit', blob)) return;
    }

    fetch('/api/content?type=page-visit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: payload,
      keepalive: true,
    }).catch(() => {});
  }

  trackVisit();
  window.addEventListener('yjc-consent-change', trackVisit);
})();
