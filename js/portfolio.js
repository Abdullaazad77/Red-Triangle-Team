
// Keep the original documents readable and only enhance when the gallery is present.
document.addEventListener('DOMContentLoaded', () => {
    const gallery = document.getElementById('portfolio');
    const grid = gallery.querySelector('.projects-grid');
    const cards = [...grid.querySelectorAll('.project-card')];
    const bySlug = new Map(cards.map(card => [card.dataset.project, card]));
    cards.forEach((card,i) => {
        const cover = card.querySelector('.cover');
        if (i % 4 && cover.matches('.mobile,.web,.research,.circuit,.intelligence')) {
            cover.classList.add('tone-' + i % 4);
        }
    });
    const categories = [...gallery.querySelectorAll('.filter-btn')];
    const search = gallery.querySelector('#project-search');
    const more = gallery.querySelector('.load-projects');
    const reset = gallery.querySelector('.reset-gallery');
    const empty = gallery.querySelector('.empty-gallery');
    const count = gallery.querySelector('#result-count');
    const dialog = document.querySelector('.project-dialog');
    const lang = dialog.querySelector('.dialog-lang');
    lang.addEventListener('click', () => document.querySelector('.language-switch').click());
    const request = dialog.querySelector('.request-similar');
    const copyStatus = dialog.querySelector('.copy-status');
    const manual = dialog.querySelector('.manual-link');
    const pageSize = 9;
    const translate = text => window.siteLocale?.t(text) ?? text;
    const normalize = text => text.toLowerCase().normalize('NFKD')
        .replace(/[\u0640\u064B-\u065F\u0670]/g, '').replace(/ى/g,'ي').replace(/ة/g,'ه').replace(/\s+/g,' ').trim();
    const categoryLabel = id => categories.find(b => b.dataset.filter === id).textContent;
    const terms = new Map();
    let selected = 'all', limit = pageSize, matches = [], current, opener;
    const files = { apps: 'app-order', web: 'website-order', hardware: 'electronics-order', research: 'order' };

    // Keep earlier search terms valid when the visitor changes languages.
    function indexCards() {
        for (const card of cards) {
            const values = ['h2','p','.project-status','.project-tags'].flatMap(sel => {
                const el = card.querySelector(sel);
                return sel === '.project-tags' ? [...el.children].map(tag => tag.textContent) : el.textContent;
            });
            const text = normalize([...values,categoryLabel(card.dataset.category),card.dataset.project].join(' '));
            const old = terms.get(card) || '';
            if (!old.includes(text)) terms.set(card, old + ' ' + text);
        }
    }

    function filter() {
        const keys = normalize(search.value).split(' ');
        matches = cards.filter(card =>
            (selected === 'all' || card.dataset.category === selected) &&
            keys.every(term => terms.get(card).includes(term)));
        const visible = new Set(matches.slice(0,limit));
        for (const card of cards) card.hidden = !visible.has(card);
        for (const button of categories) {
            const active = button.dataset.filter === selected;
            button.classList.toggle('active',active);
            button.setAttribute('aria-pressed', String(active));
        }
        reset.hidden = selected === 'all' && !search.value;
        more.hidden = limit >= matches.length;
        empty.hidden = matches.length > 0;
        count.textContent = translate('المشاريع') + ' · ' + visible.size + ' ' + translate('من') + ' ' + matches.length;
    }

    function choose(id) {
        selected = id;
        limit = pageSize;
        filter();
    }
    categories.forEach(btn => btn.addEventListener('click', () => choose(btn.dataset.filter)));
    search.addEventListener('input', () => choose(selected));
    gallery.querySelectorAll('.reset-gallery').forEach(btn => btn.addEventListener('click', () => {
        search.value = '';
        choose('all');
        search.focus({preventScroll:true});
    }));
    more.addEventListener('click', () => {
        const firstNew = matches[limit];
        limit += pageSize;
        filter();
        firstNew?.querySelector('a').focus({preventScroll:true});
    });

    function populate(card) {
        lang.lang = document.documentElement.lang === 'en' ? 'ar' : 'en';
        lang.textContent = lang.lang === 'en' ? 'EN' : 'عربي';
        current = card;
        const category = card.dataset.category;
        const title = card.querySelector('h2').textContent;
        dialog.querySelector('.art-slot').replaceChildren(card.querySelector('.cover').cloneNode(true));
        dialog.querySelector('#project-title').textContent = title;
        dialog.querySelector('.detail-meta span').textContent = categoryLabel(category);
        dialog.querySelector('.detail-meta span:last-child').textContent = card.querySelector('.project-status').textContent;
        dialog.querySelector('.full-description').textContent = card.querySelector('p').textContent;
        dialog.querySelector('.brief-prompt p').textContent = card.querySelector('.project-cue').textContent;
        dialog.querySelector('.project-tags').replaceChildren(...[...card.querySelector('.project-tags').children].map(tag => tag.cloneNode(true)));
        const orderPage = card.dataset.project === 'code-clash' ? 'game-order' : files[category];
        if (orderPage) {
            request.href = orderPage + '.html#similar=' + encodeURIComponent(title);
            request.textContent = translate(category === 'research' ? 'طلب بحث مشابه' : 'طلب مشروع مشابه');
            request.removeAttribute('target');
        } else {
            const draft = translate('مرحبًا، أود مناقشة مشروع مشابه لـ') + ' ' + title;
            request.href = 'https://wa.me/9647750828279?text=' + encodeURIComponent(draft);
            request.target = '_blank';
            request.rel = 'noopener noreferrer';
            request.textContent = translate('ناقش فكرتك مع الفريق');
        }
        copyStatus.textContent = '';
        manual.hidden = true;
        const pager = dialog.querySelector('.dialog-pager');
        pager.hidden = matches.length < 2;
        pager.querySelector('span').textContent = (matches.indexOf(card)+1) + ' / ' + matches.length;
        dialog.scrollTo({top:0,behavior:'instant'});
    }

    function followHash() {
        const card = location.hash.startsWith('#work-') && bySlug.get(location.hash.slice(6));
        if (!card) {
            if (dialog.open) dialog.close();
            return;
        }
        if (!matches.includes(card)) {
            search.value = '';
            choose('all');
        }
        if (!dialog.open) opener = document.activeElement;
        populate(card);
        if (!dialog.open) dialog.showModal();
    }
    function navigate(delta) {
        const index = (matches.indexOf(current) + delta + matches.length) % matches.length;
        const card = matches[index];
        history.replaceState(history.state, '', '#work-' + card.dataset.project);
        populate(card);
    }
    grid.addEventListener('click', event => {
        const link = event.target.closest('.view-details-btn');
        if (!link || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.button !== 0) return;
        event.preventDefault();
        history.pushState({galleryDetail:true}, '', link.hash);
        followHash();
    });
    window.addEventListener('hashchange', followHash);
    window.addEventListener('pageshow', event => { if (event.persisted) followHash(); });
    function close() {
        if (history.state?.galleryDetail) history.back();
        else {
            history.replaceState(null, '', location.href.split('#')[0]);
            dialog.close();
        }
    }
    dialog.addEventListener('cancel', event => { event.preventDefault(); close(); });
    dialog.addEventListener('close', () => {
        if (opener?.matches('.view-details-btn')) opener.focus({preventScroll:true});
        else search.focus({preventScroll:true});
    });
    dialog.addEventListener('click', event => {
        if (event.target === dialog) {
            const box = dialog.getBoundingClientRect();
            if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) close();
        }
    });
    dialog.querySelector('.close-project').addEventListener('click', close);
    dialog.querySelector('[data-previous]').addEventListener('click', () => navigate(-1));
    dialog.querySelector('[data-next-project]').addEventListener('click', () => navigate(1));
    dialog.querySelector('.copy-link').addEventListener('click', async () => {
        const url = location.href;
        try {
            await navigator.clipboard.writeText(url);
            if (url === location.href) copyStatus.textContent = translate('تم النسخ');
        } catch {
            if (url !== location.href) return;
            manual.hidden = false;
            manual.value = url;
            manual.focus();
            manual.select();
            copyStatus.textContent = translate('انسخ الرابط أدناه');
        }
    });

    gallery.classList.add('ready');
    for (const selector of ['.gallery-search','.filter-buttons','.results-line']) {
        gallery.querySelector(selector).hidden = false;
    }
    function refresh() {
        for (const card of cards) {
            const link = card.querySelector('a');
            link.setAttribute('aria-label', translate('عرض التفاصيل') + ' · ' + card.querySelector('h2').textContent);
        }
        indexCards();
        filter();
        if (dialog.open) populate(current);
    }
    document.addEventListener('site-language', refresh);
    refresh();
    followHash();
});
