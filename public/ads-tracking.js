
 // Internal testing only. Do not deploy publicly without applicable consent controls.
(() => {
    let redirected = false;
    const success = document.getElementById('signup-success');

    function go() {
        if (redirected) return;
        redirected = true;
        location.replace('/login');
    }

    window.dataLayer = window.dataLayer || [];

    window.gtag = function () {
        window.dataLayer.push(arguments);
    };

    gtag('js', new Date());

    gtag('set', 'allow_ad_personalization_signals', false);

    gtag('config', 'AW-18599327132', {
        allow_enhanced_conversions: false
    });

    const script = document.createElement('script');
    script.async = true;
    script.src = 'https://www.googletagmanager.com/gtag/js?id=AW-18599327132';
    document.head.append(script);

    if (success) {
        gtag('event', 'conversion', {
            send_to: 'AW-18599327132/oID_CIf4iMEdEJzr7KRF',
            value: 1.0,
            currency: 'USD',
            transaction_id: success.dataset.conversion,
            event_callback: () => setTimeout(go, 3000),
            event_timeout: 2000
        });

        setTimeout(go, 15000);
    }
})();
