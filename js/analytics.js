// Only loaded on the home page and blog. Keep order forms free of recording scripts.
(() => {
    if (location.protocol !== 'https:') return;
    function load(src) {
        const script = document.createElement('script');
        script.async = true;
        script.src = src;
        document.head.append(script);
    }
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag('js', new Date());
    window.gtag('config', 'G-4YWSR5JXH2', {
        allow_google_signals: false,
        allow_ad_personalization_signals: false,
        page_location: location.origin + location.pathname
    });
    load('https://www.googletagmanager.com/gtag/js?id=G-4YWSR5JXH2');
    window.clarity = window.clarity || function () {
        (window.clarity.q = window.clarity.q || []).push(arguments);
    };
    load('https://www.clarity.ms/tag/wu3vs44x23');
})();
