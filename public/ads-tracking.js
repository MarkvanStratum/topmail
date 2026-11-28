// Internal testing only; restore applicable consent controls before public use.
(() => {
    window.dataLayer = window.dataLayer || [];
    window.gtag = window.gtag || function () { window.dataLayer.push(arguments); };
    gtag('js', new Date());
    gtag('set', 'allow_ad_personalization_signals', false);
    gtag('config', 'AW-18599327132', {allow_enhanced_conversions: false});
    const script = document.createElement('script');
    script.async = true;
    script.src = 'https://www.googletagmanager.com/gtag/js?id=AW-18599327132';
    document.head.append(script);
    // The new Google Ads URL-based conversion uses this page view.
    // Keep the confirmation page open for inspection; the inbox link remains available.
})();
