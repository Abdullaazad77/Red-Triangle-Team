// Arabic is the source document. Load only the current page's local English copy.
window.siteLocale = (() => {
    const script = document.currentScript;
    const switcher = document.querySelector('.language-switch');
    const key = 'rt-language';
    const bindings = [];
    const attributes = ['title','aria-label','alt','placeholder','data-label','data-service',
        'data-name','data-role','data-experience','data-projects','data-certs','data-tags'];
    const normalize = text => text.trim().replace(/\s+/g, ' ');
    let dictionary, reverse;
    const isEnglish = () => document.documentElement.lang === 'en';
    const t = text => isEnglish() ? dictionary.get(text) ?? text : text;

    // Capture static copy once, before reviews, summaries or user data are inserted.
    function collect(root) {
        for (const el of root.querySelectorAll('*')) {
            if (el.matches('script,style,noscript,.language-switch')) continue;
            if (el.tagName === 'TEMPLATE') collect(el.content);
            for (const name of attributes) {
                const value = el.getAttribute(name);
                if (value && /[\u0600-\u06ff]/.test(value)) {
                    bindings.push(() => el.setAttribute(name, t(normalize(value))));
                }
            }
            if (el.matches('textarea')) continue;
            for (const node of el.childNodes) {
                if (node.nodeType !== Node.TEXT_NODE || !/[\u0600-\u06ff]/.test(node.data)) continue;
                const source = node.data;
                const label = normalize(source);
                if (el.matches('.cyber-text')) {
                    bindings.push(() => {
                        clearInterval(el.decryptInterval);
                        el.textContent = el.dataset.targetText = t(label);
                    });
                } else {
                    bindings.push(() => {
                        node.data = isEnglish() ? source.replace(source.trim(), () => t(label)) : source;
                    });
                }
            }
        }
    }
    collect(document);
    function render(english) {
        const html = document.documentElement;
        html.lang = english ? 'en' : 'ar';
        html.dir = english ? 'ltr' : 'rtl';
        switcher.textContent = english ? 'عربي' : 'EN';
        switcher.lang = english ? 'ar' : 'en';
        switcher.setAttribute('aria-label', english ? 'التبديل إلى العربية' : 'Switch to English');
        bindings.forEach(apply => apply());
        for (const el of document.querySelectorAll('#reviewStatus,#requestStatus,#couponMessage,#orderStatus,#fileNameDisplay,#submitRevBtn,#toastMessage,.reviews-message')) {
            const value = el.textContent;
            const next = english ? dictionary.get(value) : reverse.get(value);
            if (next) el.textContent = next;
        }
        for (const el of document.querySelectorAll('input,select,textarea')) {
            if (el.validity.customError) el.setCustomValidity('');
        }
        document.dispatchEvent(new Event('site-language'));
    }

    function apply(english, persist = false) {
        if (english === isEnglish()) return;
        if (english && !dictionary) {
            switcher.disabled = true;
            const bundle = document.createElement('script');
            bundle.src = new URL('en/' + script.dataset.page + '.js', script.src);
            bundle.onload = () => {
                switcher.disabled = false;
                if (dictionary) apply(true, persist);
            };
            bundle.onerror = () => {
                switcher.disabled = false;
                switcher.title = 'تعذّر تحميل الإنجليزية. حاول مجددًا.';
                switcher.setAttribute('aria-label', switcher.title);
            };
            document.head.append(bundle);
            return;
        }
        switcher.removeAttribute('title');
        render(english);
        if (persist) {
            try { localStorage.setItem(key, document.documentElement.lang); } catch { /* optional */ }
        }
    }
    function restore() {
        try { apply(localStorage.getItem(key) === 'en'); } catch { /* storage disabled */ }
    }
    switcher.hidden = false;
    switcher.addEventListener('click', () => apply(!isEnglish(), true));
    window.addEventListener('pageshow', event => { if (event.persisted) restore(); });
    restore();
    return {
        t, isEnglish,
        register(entries) {
            dictionary = new Map(Object.entries(entries));
            reverse = new Map([...dictionary].map(([ar,en]) => [en,ar]));
        }
    };
})();
