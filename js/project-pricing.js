// Indicative IQD only. Values are independent of the translated option labels.
const projectPricing = (() => {
    const {rates, calculate} = typeof module !== 'undefined' ? require('./project-rates.js') : projectRates;

    function mount(form) {
        const panel = form.querySelector('[data-pricing]');
        const service = panel.dataset.pricing;
        const rate = rates[service];
        const options = panel.querySelector('#estimateOptions');
        const toggle = panel.querySelector('#toggleEstimate');
        const finish = panel.querySelector('#finishEstimate');
        const total = panel.querySelector('output');
        const list = panel.querySelector('dl');
        const count = panel.querySelector('input[type=number]');
        const selects = [...panel.querySelectorAll('select')];
        const extras = [...panel.querySelectorAll('input[type=checkbox]')];
        const note = panel.querySelector('#estimateNote');
        const consultationNote = panel.querySelector('#consultationNote');
        const format = new Intl.NumberFormat('en-US');
        const t = text => globalThis.siteLocale?.t(text) ?? text;
        const money = amount => document.documentElement.lang === 'en'
            ? 'IQD ' + format.format(amount) : format.format(amount) + ' د.ع';

        function refresh() {
            const choices = {};
            for (const field of selects) choices[field.name] = field.selectedOptions[0]?.dataset.rate;
            const consultation = choices.deliverable === 'consultation';
            for (const field of extras) {
                choices[field.name] = field.checked;
                field.parentElement.querySelector('bdi').textContent = consultation ? '' : '+ ' + money(rate[field.name]);
            }
            if (service === 'electronics') {
                note.hidden = consultation;
                consultationNote.hidden = !consultation;
            }
            const valid = count.validity.valid;
            panel.querySelector('[data-unit]').textContent = valid
                ? (consultation ? '' : money(rate.unit) + ' ' + t(rate.per))
                : t('أدخل عددًا صحيحًا ضمن النطاق الموضح.') + ' (' + count.min + '–' + count.max + ')';
            list.replaceChildren();
            if (!valid) {
                total.textContent = '—';
                return;
            }
            const units = count.valueAsNumber - Number(count.min);
            const items = calculate(service, choices, units);
            const labels = {base: t('التكلفة الأساسية'), units: t(rate.item) + ' × ' + units, consultation: t('استشارة تقنية')};
            let sum = 0;
            for (const [key, amount] of Object.entries(items)) {
                const term = document.createElement('dt');
                const value = document.createElement('dd');
                const field = form.elements[key];
                term.textContent = labels[key] ?? field.selectedOptions?.[0].textContent ?? field.dataset.label;
                value.textContent = money(amount);
                list.append(term, value);
                sum += amount;
            }
            total.textContent = money(sum);
        }

        // One set of inputs for both the anonymous preview and the details step.
        function expand(open) {
            options.hidden = !open;
            toggle.setAttribute('aria-expanded', String(open));
            toggle.textContent = t(open ? 'طي الحاسبة' : 'احسب التكلفة');
        }
        function showStep(index) {
            form.querySelector(index === 0 ? '#estimatePreview' : '#estimateSlot').append(panel);
            toggle.hidden = finish.hidden = index !== 0;
            expand(index !== 0);
            refresh();
        }
        toggle.addEventListener('click', () => {
            expand(options.hidden);
            panel.scrollIntoView({block:'start', behavior:'instant'});
        });
        finish.addEventListener('click', () => {
            expand(false);
            form.elements.clientName.focus({preventScroll:true});
            form.querySelector('#clientHeading').scrollIntoView({block:'start', behavior:'instant'});
        });
        options.addEventListener('input', refresh);
        document.addEventListener('site-language', () => {
            expand(!options.hidden);
            refresh();
        });
        window.addEventListener('pageshow', refresh);
        showStep(0);
        return {showStep, entry() {
            refresh();
            return [t('التكلفة التقديرية'), total.textContent];
        }};
    }
    return {mount, calculate};
})();
if (typeof module !== 'undefined') module.exports = projectPricing;
else globalThis.projectPricing = projectPricing;
