const serviceText = text => globalThis.siteLocale?.t(text) ?? text;
function buildRequestMessage(service, entries) {
    return [service, ...entries.filter(([, value]) => value.trim()).map(([label, value]) => `${label}: ${value.trim()}`)].join('\n');
}

if (typeof module !== 'undefined') module.exports = { buildRequestMessage };

if (typeof document !== 'undefined') document.addEventListener('DOMContentLoaded', () => {
    const form = document.getElementById('serviceOrderForm');
    if (!form) return;
    const steps = [...form.querySelectorAll('.form-step')];
    const indicators = [...document.querySelectorAll('.progress-step')];
    const fields = [...form.querySelectorAll('[data-label]')];
    const quote = globalThis.projectPricing?.mount(form);
    const message = document.getElementById('requestStatus');
    const contact = document.getElementById('whatsappRequest');
    const draftButton = document.getElementById('prepareWhatsapp');
    const newRequest = document.getElementById('newRequest');
    const submitButton = form.querySelector('[type=submit]');
    const editButton = steps[steps.length - 1].querySelector('[data-back]');
    let pending = false;
    let saved = false;
    let requestId;
    let statusText = '';
    let showReference = false;
    function notify(text, reference = false) {
        statusText = text;
        showReference = reference;
        message.textContent = serviceText(text);
        if (saved) document.dispatchEvent(new Event('order-saved'));
        if (reference && requestId) {
            const code = document.createElement('bdi');
            code.dir = 'ltr';
            code.textContent = requestId;
            message.append(code);
        }
    }
    let currentStep = 0;
    form.noValidate = true;
    const deadline = form.elements.deadline;
    const today = new Date();
    deadline.min = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;

    function invalidField(step) {
        for (const field of step.querySelectorAll('input, select, textarea')) {
            field.setCustomValidity('');
            if (field.required && !field.value.trim()) field.setCustomValidity(serviceText('يرجى تعبئة هذا الحقل.'));
            if (field.type === 'tel' && !/^\+?[0-9٠-٩۰-۹]{7,15}$/.test(field.value.replace(/[\s.-]/g, ''))) {
                field.setCustomValidity(serviceText('أدخل رقم هاتف صحيحًا، مع رمز الدولة عند الحاجة.'));
            }
            if (!field.checkValidity()) return field;
        }
    }

    function validate(step) {
        const field = invalidField(step);
        if (field) {
            field.reportValidity();
            field.focus();
            return false;
        }
        return true;
    }

    function requestEntries() {
        const entries = fields.filter(field => field.type === 'checkbox' ? field.checked : field.value.trim())
            .map(field => [field.dataset.label, field.type === 'checkbox' ? serviceText('نعم') : field.value]);
        if (quote) entries.push(quote.entry());
        return entries;
    }
    function refreshSummary() {
        const summary = document.getElementById('requestSummary');
        summary.replaceChildren();
        requestEntries().forEach(([label, answer]) => {
            const term = document.createElement('dt');
            const value = document.createElement('dd');
            term.textContent = label;
            value.textContent = answer;
            summary.append(term, value);
        });
    }
    function prepareDraft() {
        const text = buildRequestMessage(form.dataset.service, requestEntries());
        contact.href = `https://wa.me/9647750828279?text=${encodeURIComponent(text)}`;
    }
    document.addEventListener('site-language', () => {
        if (currentStep === steps.length - 1) refreshSummary();
        if (!contact.hidden) prepareDraft();
        if (statusText) notify(statusText, showReference);
    });
    function showStep(index) {
        currentStep = index;
        quote?.showStep(index);
        steps.forEach((step, i) => {
            step.classList.toggle('active-step', i === index);
            step.hidden = i !== index;
        });
        indicators.forEach((indicator, i) => {
            indicator.classList.toggle('active', i <= index);
            if (i === index) indicator.setAttribute('aria-current', 'step');
            else indicator.removeAttribute('aria-current');
        });
        document.getElementById('progressBar').style.width = `${index / (steps.length - 1) * 100}%`;
        if (index === steps.length - 1) refreshSummary();
        const heading = steps[index].querySelector('h2');
        heading.focus({preventScroll: true});
        heading.scrollIntoView?.({block:'start', behavior:'instant'});
    }

    form.addEventListener('input', event => {
        if (typeof event.target.setCustomValidity === 'function') event.target.setCustomValidity('');
        contact.hidden = true;
        contact.removeAttribute('href');
        requestId = undefined;
        notify('');
    });
    form.querySelectorAll('[data-next]').forEach(button => button.addEventListener('click', () => {
        if (validate(steps[currentStep])) showStep(currentStep + 1);
    }));
    form.querySelectorAll('[data-back]').forEach(button => button.addEventListener('click', () => showStep(currentStep - 1)));
    function validOrder() {
        for (let i = 0; i < steps.length; i++) {
            if (invalidField(steps[i])) {
                showStep(i);
                validate(steps[i]);
                return false;
            }
        }
        return true;
    }

    draftButton.addEventListener('click', () => {
        if (pending || saved || !validOrder()) return;
        prepareDraft();
        contact.hidden = false;
        if (!requestId) notify('تم تجهيز رسالتك. افتح واتساب ثم اضغط إرسال هناك لإيصال الطلب إلى الفريق. لم يُرسل الطلب بعد.');
        contact.focus();
    });
    form.addEventListener('submit', async event => {
        event.preventDefault();
        if (pending || saved) return;
        if (currentStep < steps.length - 1) {
            if (validate(steps[currentStep])) showStep(currentStep + 1);
            return;
        }
        if (!validOrder()) return;
        pending = true;
        draftButton.disabled = editButton.disabled = submitButton.disabled = true;
        contact.hidden = true;
        contact.removeAttribute('href');
        notify('جارٍ إرسال الطلب…');
        let reason;
        try {
            // Keep the same reference when retrying an unconfirmed write.
            if (!requestId) requestId = 'RT-' + Array.from(crypto.getRandomValues(new Uint8Array(10)),
                byte => byte.toString(16).padStart(2, '0')).join('').toUpperCase();
            const answers = {};
            for (const field of fields) {
                if (field.type === 'checkbox') answers[field.name] = field.checked;
                else if (field.tagName === 'SELECT') answers[field.name] = field.selectedOptions[0]?.dataset.code || '';
                else answers[field.name] = field.value.trim();
            }
            const service = form.dataset.kind;
            const payload = {action:'service_order', service, requestId, answers};
            saved = await requestTools.send(requestTools.ordersUrl, payload, 60000, code => { reason = code; },
                result => result?.status === 'success' && result.success === true &&
                    result.service === service && result.requestId === requestId);
        } catch {
            reason = 'unavailable';
        } finally {
            pending = false;
            draftButton.disabled = editButton.disabled = submitButton.disabled = false;
        }
        if (saved) {
            draftButton.hidden = editButton.hidden = submitButton.hidden = true;
            newRequest.hidden = false;
            notify('تم حفظ طلبك بنجاح. رقم الطلب', true);
        } else if (reason === 'limited') {
            notify('بلغت الحد المؤقت للطلبات. انتظر عشر دقائق قبل المحاولة مجددًا.');
        } else if (reason === 'invalid') {
            notify('راجع الحقول المطلوبة ورقم الهاتف والموعد ثم أعد المحاولة.');
        } else if (reason === 'busy' || reason === 'unavailable') {
            notify('خدمة الحفظ غير متاحة حاليًا. حاول لاحقًا أو استخدم واتساب.');
        } else {
            notify('تعذّر تأكيد الحفظ. تحقّق مع الفريق أو أعد المحاولة من هذه الصفحة بنفس البيانات.', true);
        }
        message.focus();
    });
});
