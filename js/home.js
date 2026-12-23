
// Navigation stays visible when JavaScript is unavailable.
document.addEventListener('DOMContentLoaded', () => {
    const header = document.querySelector('.header');
    const button = header.querySelector('.nav-toggle');
    const nav = document.getElementById('mainNav');
    const compact = matchMedia('(max-width: 1024px)');
    function setOpen(open) {
        button.setAttribute('aria-expanded', String(open));
        nav.hidden = compact.matches && !open;
    }
    function resizeMenu() {
        button.hidden = !compact.matches;
        setOpen(false);
        header.classList.add('menu-ready');
    }
    button.addEventListener('click', () => setOpen(nav.hidden));
    header.addEventListener('click', event => {
        if (event.target.closest('a')) setOpen(false);
    });
    document.addEventListener('click', event => {
        if (!header.contains(event.target) && !nav.hidden && compact.matches) setOpen(false);
    });
    header.addEventListener('focusout', event => {
        if (event.relatedTarget && !header.contains(event.relatedTarget)) setOpen(false);
    });
    compact.addEventListener('change', resizeMenu);
    resizeMenu();

    // The original SVG folds and their larger, keyboard-accessible controls
    // operate the same panels. Keep the geometry fixed when language changes.
    const vision = document.getElementById('vision');
    const switches = vision.querySelector('.vision-switches');
    const sides = [...switches.querySelectorAll('button')];
    const folds = vision.querySelectorAll('[data-fold]');
    function chooseSide(key) {
        vision.dataset.active = key;
        for (const button of sides) {
            const active = button.dataset.side === key;
            button.setAttribute('aria-pressed', String(active));
            document.getElementById(button.getAttribute('aria-controls')).hidden = !active;
        }
        folds.forEach(fold => fold.classList.toggle('lit', fold.dataset.fold === key));
        vision.querySelectorAll('[data-line]').forEach(line => line.classList.toggle('lit', line.dataset.line === key));
    }
    for (const button of sides) {
        button.addEventListener('click', () => chooseSide(button.dataset.side));
    }
    for (const fold of folds) {
        fold.addEventListener('click', () => chooseSide(fold.dataset.fold));
    }
    chooseSide('apps');
    switches.hidden = false;
    vision.querySelector('.vision-hint').hidden = false;

    const process = document.getElementById('process');
    const stages = [...process.querySelectorAll('article')];
    const timeline = process.querySelector('.process-steps');
    const controls = process.querySelector('.process-controls');
    const [back, next, start] = controls.children;
    const icons = ['bx-file-blank','bx-target-lock','bx-network-chart','bx-code-alt','bx-check-shield','bx-rocket'];
    let active = 0;
    const markers = stages.map((stage, i) => {
        const marker = document.createElement('button');
        marker.type = 'button';
        const number = document.createElement('b');
        number.textContent = String(i + 1).padStart(2, '0');
        marker.append(number, document.createElement('span'));
        marker.addEventListener('click', () => showStage(i));
        timeline.append(marker);
        const icon = document.createElement('i');
        icon.className = 'bx ' + icons[i];
        icon.setAttribute('aria-hidden', 'true');
        stage.prepend(icon);
        return marker;
    });
    function showStage(index) {
        active = index;
        stages.forEach((stage, i) => {
            stage.hidden = i !== index;
            const marker = markers[i];
            const label = stage.querySelector('h3').textContent;
            marker.lastElementChild.textContent = label;
            marker.setAttribute('aria-label', (i + 1) + ' · ' + label);
            marker.classList.toggle('passed', i < index);
            if (i === index) marker.setAttribute('aria-current', 'step');
            else marker.removeAttribute('aria-current');
        });
        timeline.style.setProperty('--progress', index / (stages.length - 1));
        back.disabled = index === 0;
        next.hidden = index === stages.length - 1;
        start.hidden = !next.hidden;
    }
    back.addEventListener('click', () => {
        showStage(active - 1);
        if (back.disabled) markers[0].focus({preventScroll:true});
    });
    next.addEventListener('click', () => {
        showStage(active + 1);
        if (next.hidden) start.focus({preventScroll:true});
    });
    document.addEventListener('site-language', () => showStage(active));
    timeline.hidden = controls.hidden = false;
    process.classList.add('interactive');
    showStage(0);

    // One accessible list, with a visual copy for the seamless loop.
    const band = document.querySelector('.tech-band');
    const toggle = band.querySelector('.tech-toggle');
    const list = band.querySelector('.tech-list');
    const copy = list.cloneNode(true);
    copy.setAttribute('aria-hidden', 'true');
    list.after(copy);
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    let paused = false;
    function updateBand() {
        toggle.hidden = reduced.matches;
        band.classList.toggle('rolling', !paused && !reduced.matches);
        const label = paused ? 'تشغيل الحركة' : 'إيقاف وعرض الكل';
        toggle.lastElementChild.textContent = window.siteLocale?.t(label) ?? label;
    }
    toggle.addEventListener('click', () => {
        paused = !paused;
        updateBand();
    });
    reduced.addEventListener('change', updateBand);
    document.addEventListener('site-language', updateBand);
    updateBand();
    if ('IntersectionObserver' in window) {
        new IntersectionObserver(([entry]) => {
            band.classList.toggle('offscreen', !entry.isIntersecting);
        }).observe(band);
    }

    // Keep the floating contact button clear of controls at the bottom edge.
    const whatsapp = document.querySelector('.floating-whatsapp');
    const whatsappLink = new URL(whatsapp.href);
    const greeting = whatsappLink.searchParams.get('text');
    function localizeGreeting() {
        whatsappLink.searchParams.set('text', window.siteLocale?.t(greeting) ?? greeting);
        whatsapp.href = whatsappLink.href;
    }
    document.addEventListener('site-language', localizeGreeting);
    localizeGreeting();
    const actions = document.querySelectorAll('.home-content, #vision, #process, .tech-band, .faq-list');
    let edge;
    function watchBottomEdge() {
        edge?.disconnect();
        if (!compact.matches || !('IntersectionObserver' in window)) {
            whatsapp.classList.remove('near-actions');
            return;
        }
        const overlapping = new Set();
        edge = new IntersectionObserver(entries => {
            for (const entry of entries) {
                if (entry.isIntersecting) overlapping.add(entry.target);
                else overlapping.delete(entry.target);
            }
            whatsapp.classList.toggle('near-actions', overlapping.size > 0);
        }, { rootMargin: '-' + Math.max(0, innerHeight - (matchMedia('(max-width: 768px)').matches ? 74 : 96)) + 'px 0px 0px 0px' });
        actions.forEach(element => edge.observe(element));
    }
    let resizeFrame;
    window.addEventListener('resize', () => {
        cancelAnimationFrame(resizeFrame);
        resizeFrame = requestAnimationFrame(watchBottomEdge);
    });
    watchBottomEdge();

    // Keep focus inside the visible dialog and return to the card or button on close.
    for (const modal of document.querySelectorAll('.cv-modal')) {
        let opener;
        const close = modal.querySelector('.close-cv');
        const content = modal.querySelector('.cv-content');
        new MutationObserver(() => {
            if (modal.classList.contains('show')) {
                opener = document.activeElement;
                content.scrollTop = 0;
                close.focus({preventScroll:true});
            } else {
                opener?.focus({preventScroll:true});
            }
        }).observe(modal, {attributes:true, attributeFilter:['class']});
        modal.addEventListener('keydown', event => {
            if (event.key !== 'Tab') return;
            const controls = [...modal.querySelectorAll('button:enabled, input:enabled, select:enabled, textarea:enabled')]
                .filter(el => el.tabIndex >= 0 && el.getClientRects().length);
            const last = controls.at(-1);
            if (event.shiftKey && event.target === close) {
                event.preventDefault();
                last.focus();
            } else if (!event.shiftKey && event.target === last) {
                event.preventDefault();
                close.focus();
            }
        });
    }
    document.addEventListener('keydown', event => {
        if (event.key !== 'Escape') return;
        const dialog = document.querySelector('.cv-modal.show');
        if (dialog) dialog.classList.remove('show');
        else if (compact.matches && !nav.hidden) {
            setOpen(false);
            button.focus();
        }
    });
});
