import {googlePhoneReplacementBootstrap} from './googlePhoneReplacement.ts';
/** Gate vendor loading by the actual browser host, including production builds used in QA. */
export function googleTagBootstrap(options: {
  hostname: string;
  measurementId: string;
  adsId: string;
  phoneConversionLabel?: string;
  phoneNumber?: string;
}): string {
  const config = JSON.stringify(options).replace(/</g, '\\u003c');
  return `(function () {
  var config = ${config};
  var host = window.location.hostname.toLowerCase();
  if (host !== config.hostname && host !== 'www.' + config.hostname) return;
  if (navigator.webdriver === true) return;
  try { if (sessionStorage.getItem('p5_analytics_disabled') === '1') return; } catch (e) {}
  if (document.getElementById('p5-google-tag')) return;
  window.dataLayer = window.dataLayer || [];
  window.gtag = window.gtag || function () { window.dataLayer.push(arguments); };
  var consentSet = false;
  for (var i = 0; i < window.dataLayer.length; i++) {
    var row = window.dataLayer[i];
    if (row && row[0] === 'consent' && row[1] === 'default') consentSet = true;
  }
  if (!consentSet) {
    window.gtag('consent', 'default', {
      analytics_storage: 'granted',
      ad_storage: 'granted',
      ad_user_data: 'granted',
      ad_personalization: 'granted',
      wait_for_update: 500
    });
  }
  window.gtag('js', new Date());
  window.gtag('config', config.measurementId);
  window.gtag('config', config.adsId);
  ${googlePhoneReplacementBootstrap()}
  function entryPath() {
    try {
      if (window.p5Consent && window.p5Consent.analytics_storage === 'granted') {
        if (!sessionStorage.getItem('p5_entry_path')) sessionStorage.setItem('p5_entry_path', window.location.pathname);
      } else if (window.p5ConsentResolved) sessionStorage.removeItem('p5_entry_path');
    } catch (e) {}
  }
  window.addEventListener('p5:consent', entryPath); entryPath();
  // Retain a privacy-bounded first and latest campaign touch for real visitors.
  // This is acquisition metadata only, never a lead or a conversion event.
  function rememberCampaign() {
    try {
      var consent = window.p5Consent || {};
      if (consent.ad_storage !== 'granted' || consent.ad_user_data !== 'granted' || consent.analytics_storage !== 'granted') {
        sessionStorage.removeItem('p5_attribution_first_v1');
        sessionStorage.removeItem('p5_attribution_latest_v1');
        return;
      }
      var query = new URLSearchParams(window.location.search || '');
      var allowed = ['gclid', 'gbraid', 'wbraid', 'fbclid', 'utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content'];
      var touch = { landing_page: window.location.pathname || '/' };
      var hasCampaign = false;
      for (var i = 0; i < allowed.length; i++) {
        var key = allowed[i];
        var value = query.get(key);
        if (value && value.length <= 300 && /^[A-Za-z0-9._~:-]+$/.test(value)) {
          touch[key] = value;
          hasCampaign = true;
        }
      }
      var ref = document.referrer ? new URL(document.referrer) : null;
      if (ref && /^https?:$/.test(ref.protocol) && ref.hostname.replace(/^www[.]/, '') !== config.hostname) touch.referrer = ref.origin;
      var firstKey = 'p5_attribution_first_v1';
      var latestKey = 'p5_attribution_latest_v1';
      if (!sessionStorage.getItem(firstKey)) sessionStorage.setItem(firstKey, JSON.stringify(touch));
      if (hasCampaign || !sessionStorage.getItem(latestKey)) sessionStorage.setItem(latestKey, JSON.stringify(touch));
    } catch (e) { /* No storage or invalid campaign data must never block a form. */ }
  }
  if (window.addEventListener) window.addEventListener('p5:consent', rememberCampaign);
  rememberCampaign();
  var script = document.createElement('script');
  script.id = 'p5-google-tag';
  script.async = true;
  script.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(config.measurementId);
  document.head.appendChild(script);
})();`;
}
