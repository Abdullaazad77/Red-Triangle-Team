// All enhancements are optional. Navigation and page content work without this file.
document.addEventListener('DOMContentLoaded', () => {
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    // Only confirmed saves emit this event. No customer fields leave the form.
    document.addEventListener('order-saved', () => {
        const target = document.querySelector('#requestStatus, #cyberToast .toast-icon');
        if (!target || target.querySelector('.order-seal')) return;
        const seal = document.createElement('span');
        seal.className = 'order-seal';
        seal.setAttribute('aria-hidden','true');
        seal.innerHTML = '<i></i><i></i><i></i><svg viewBox="0 0 32 32"><path d="m8 16 5.5 5.5L24 10" pathLength="1"/></svg>';
        target.prepend(seal);
    });
    const line = document.createElement('div');
    const up = document.createElement('button');
    line.className = 'reading-progress';
    line.setAttribute('aria-hidden', 'true');
    up.type = 'button';
    up.className = 'back-to-top';
    up.hidden = true;
    function label() {
        up.setAttribute('aria-label', document.documentElement.lang === 'en' ? 'Back to top' : 'العودة إلى الأعلى');
    }
    label();
    document.addEventListener('site-language', label);
    document.body.append(line, up);
    up.addEventListener('click', () => {
        const first = document.querySelector('header a, header button');
        first?.focus({preventScroll:true});
        window.scrollTo({top:0, behavior: reduced.matches ? 'instant' : 'smooth'});
    });

    let pending = false;
    function update() {
        pending = false;
        const distance = document.documentElement.scrollHeight - innerHeight;
        const ratio = distance > 0 ? Math.max(0, Math.min(1, scrollY / distance)) : 0;
        const show = scrollY > Math.min(360, innerHeight * .55);
        // Keep the floating control out of the way of form actions on narrow screens.
        let obstructing = false;
        if (show && innerWidth <= 900) {
            const rect = up.getBoundingClientRect();
            const x = rect.width ? rect.right - 6 : 48;
            const y = rect.height ? rect.top + 22 : innerHeight - 36;
            obstructing = [y, y - 19, y + 19].some(at =>
                document.elementsFromPoint(x, at).some(el => el !== up &&
                    el.closest('a,button,select,input,textarea,summary,label,.step-buttons')));
        }
        up.classList.toggle('obstructing', obstructing);
        line.style.transform = 'scaleX(' + ratio + ')';
        up.hidden = !show;
        if (show) up.style.setProperty('--progress', (ratio * 100).toFixed(2) + '%');
    }
    function schedule() {
        if (pending) return;
        pending = true;
        requestAnimationFrame(update);
    }
    window.addEventListener('scroll', schedule, {passive:true});
    window.addEventListener('resize', schedule);
    window.addEventListener('pageshow', schedule);
    if ('ResizeObserver' in window) new ResizeObserver(schedule).observe(document.body);
    update();

    // Reveal on first entry only. Content is never hidden while waiting for JS.
    if (!reduced.matches && 'IntersectionObserver' in window) {
        const reveal = new IntersectionObserver(entries => {
            for (const {target, isIntersecting, boundingClientRect} of entries) {
                if (!isIntersecting) continue;
                reveal.unobserve(target);
                if (boundingClientRect.top > 0 && !reduced.matches) target.classList.add('enter-view');
            }
        });
        document.querySelectorAll('body > section:not(.home,#technologies), #tech-title, .blog-card, .legal-section, .policy-section, .article-body > h2, .article-cta')
            .forEach(el => reveal.observe(el));
    }

    const cards = document.querySelectorAll('.services-list > div, .project-card');
    if (!cards.length) return;
    const fine = matchMedia('(hover:hover) and (pointer:fine)');
    let frame;
    function clear(event) {
        cancelAnimationFrame(frame);
        frame = 0;
        if (event) event.currentTarget.classList.remove('card-lit');
        else for (const card of cards) card.classList.remove('card-lit');
    }
    function move(event) {
        if (event.pointerType === 'touch') return;
        const card = event.currentTarget;
        cancelAnimationFrame(frame);
        frame = requestAnimationFrame(() => {
            const rect = card.getBoundingClientRect();
            const x = (event.clientX - rect.left) / rect.width;
            const y = (event.clientY - rect.top) / rect.height;
            card.style.setProperty('--light-x', x * 100 + '%');
            card.style.setProperty('--light-y', y * 100 + '%');
            card.style.setProperty('--pitch', (0.5 - y) * 6 + 'deg');
            card.style.setProperty('--yaw', (x - 0.5) * 7 + 'deg');
            card.classList.add('card-lit');
        });
    }
    function syncPointer() {
        clear();
        const listen = fine.matches && !reduced.matches ? 'addEventListener' : 'removeEventListener';
        for (const card of cards) {
            card[listen]('pointermove', move, {passive:true});
            card[listen]('pointerleave', clear);
            card[listen]('pointercancel', clear);
        }
    }
    fine.addEventListener('change', syncPointer);
    reduced.addEventListener('change', syncPointer);
    syncPointer();
});
