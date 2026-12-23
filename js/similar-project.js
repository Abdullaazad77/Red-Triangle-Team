// A public portfolio title only. Never replace a visitor's draft or submit a form.
(() => {
    const name = document.querySelector('#projectName, #researchTitle');
    if (!name || !location.hash.startsWith('#similar=')) return;
    const title = new URLSearchParams(location.hash.slice(1)).get('similar')?.trim();
    if (!title || title.length > name.maxLength || /[\x00-\x1f\x7f<>]/.test(title)) return;
    if (name.value) return;
    name.value = title;
    const intro = document.createElement('p');
    intro.className = 'order-reference';
    const label = document.createElement('strong');
    const value = document.createElement('bdi');
    const clear = document.createElement('button');
    clear.type = 'button';
    clear.textContent = '×';
    value.textContent = title;
    function localize() {
        const en = document.documentElement.lang === 'en';
        label.textContent = en ? 'Similar project' : 'مشروع مشابه';
        clear.setAttribute('aria-label', en ? 'Remove project reference' : 'إزالة المشروع المرجعي');
    }
    localize();
    document.addEventListener('site-language', localize);
    intro.append(label, value, clear);
    name.form.querySelector('.form-step').prepend(intro);
    function dismiss() {
        intro.remove();
        document.removeEventListener('site-language', localize);
        if (location.protocol !== 'file:') history.replaceState(history.state, '', location.pathname + location.search);
    }
    clear.addEventListener('click', () => {
        if (name.value === title) {
            name.value = '';
            name.dispatchEvent(new Event('input', {bubbles:true}));
        }
        dismiss();
    });
    name.form.addEventListener('reset', dismiss, {once:true});
})();
