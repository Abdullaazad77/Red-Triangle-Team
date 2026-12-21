// =========================================
// ثوابت الأسعار والإعدادات
// =========================================
const BASE_PRICE = 20000;
const PRACTICAL_PRICE = 40000; // سعر الجانب العملي
const WEB_APP_URL = "https://script.google.com/macros/s/AKfycbxY0JJ4KT1RpYPEjwaLeuU3FLJM9-aBUzdlIg8MGLCUwuAyBRiKjkgGEMq8NeUQ7Uf1/exec";

let isDiscountApplied = false;

const form = document.getElementById('orderForm');
const field = id => document.getElementById(id);
const fileInput = field('projectFile');
const service = field('serviceType');
const statusLine = field('orderStatus');
const services = new Map(Array.from(service.options).filter(option => option.value)
    .map(option => [option.value, option.text]));
let sending = false;
let currentStep = 1;
form.noValidate = true;

function goToStep(number) {
    currentStep = number;
    form.querySelectorAll('.form-step').forEach(step => step.classList.toggle('active-step', step.id === 'step' + number));
    const steps = document.querySelectorAll('.progress-step');
    steps.forEach((step, i) => step.classList.toggle('active', i < number));
    field('progressBar').style.width = (number - 1) / (steps.length - 1) * 100 + '%';
}

function validateStep(number) {
    field('deadline').min = todayInBaghdad();
    for (const input of field('step' + number).querySelectorAll('input,textarea,select')) {
        input.setCustomValidity('');
        if (input.required && !input.value.trim()) input.setCustomValidity('يرجى تعبئة هذا الحقل.');
        if (input.maxLength > 0 && input.value.length > input.maxLength) input.setCustomValidity('النص أطول من الحد المسموح.');
        if (input === service && !services.has(input.value)) input.setCustomValidity('اختر الخدمة المطلوبة.');
        if (input.id === 'phone' && !/^\+?[0-9٠-٩۰-۹]{7,15}$/.test(input.value.replace(/[\s().-]/g, ''))) {
            input.setCustomValidity('أدخل رقم هاتف صحيحًا، مع رمز الدولة عند الحاجة.');
        }
        if (!input.checkValidity()) {
            goToStep(number);
            input.reportValidity();
            input.focus();
            return false;
        }
    }
    return true;
}

form.querySelectorAll('[data-next]').forEach(button => button.addEventListener('click', () => {
    if (validateStep(currentStep)) goToStep(Number(button.dataset.next));
}));
form.querySelectorAll('[data-back]').forEach(button => button.addEventListener('click', () => goToStep(Number(button.dataset.back))));
form.addEventListener('input', event => {
    event.target.setCustomValidity('');
    statusLine.textContent = '';
});

function calculate() {
    let total = BASE_PRICE + (services.has(service.value) ? Number(service.value) : 0);
    if (field('isPractical').checked) total += PRACTICAL_PRICE;
    const days = (Date.parse(field('deadline').value) - Date.parse(todayInBaghdad())) / 86400000;
    if (days > 0 && days <= 2) total *= 1.5;
    else if (days > 2 && days <= 5) total *= 1.2;
    if (isDiscountApplied) total -= total * (parseFloat(SECRET_CONFIG.discount) / 100);
    const estimate = Math.floor(total).toLocaleString() + ' د.ع';
    field('priceValue').textContent = estimate;
    return estimate;
}

field('applyCoupon').addEventListener('click', () => {
    const input = field('couponInput').value.trim();
    const active = hasActivePromotion();
    isDiscountApplied = active && !!input && input.toUpperCase() === SECRET_CONFIG.code.toUpperCase();
    const message = field('couponMessage');
    message.textContent = isDiscountApplied ? 'تم تفعيل خصم ' + SECRET_CONFIG.discount + ' بنجاح!' :
        active ? 'كود الخصم غير صحيح!' : 'لا يوجد عرض خصم ساري حاليًا.';
    message.style.color = isDiscountApplied ? '#00ff00' : '#ff0000';
    message.style.display = 'block';
    if (isDiscountApplied) {
        field('priceValue').classList.add('price-changed');
        setTimeout(() => field('priceValue').classList.remove('price-changed'), 600);
    }
    calculate();
});
field('couponInput').addEventListener('input', () => {
    isDiscountApplied = false;
    field('couponMessage').style.display = 'none';
    calculate();
});
form.addEventListener('change', calculate);
calculate();

// Screen common file signatures before reading the whole file. Archives remain untrusted.
async function attachmentInfo(file) {
    if (!file.size || file.size > 10 * 1024 * 1024) throw new Error('اختر ملفًا غير فارغ بحجم لا يتجاوز 10 ميجابايت.');
    const extension = /\.([a-z0-9]+)$/i.exec(file.name)?.[1].toLowerCase();
    const bytes = new Uint8Array(await file.slice(0, 64).arrayBuffer());
    const head = String.fromCharCode(...bytes);
    const zip = /^PK(?:\x03\x04|\x05\x06)/.test(head);
    const types = {
        pdf: [head.startsWith('%PDF-'), 'application/pdf'],
        zip: [zip, 'application/zip'],
        docx: [zip, 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'],
        jpg: [head.startsWith('\xff\xd8\xff'), 'image/jpeg'],
        png: [head.startsWith('\x89PNG\r\n\x1a\n'), 'image/png'],
        webp: [head.startsWith('RIFF') && head.slice(8, 12) === 'WEBP', 'image/webp'],
        gif: [/^GIF8[79]a/.test(head), 'image/gif'],
        bmp: [head.startsWith('BM'), 'image/bmp'],
        tif: [/^(II\x2a\x00|MM\x00\x2a)/.test(head), 'image/tiff'],
        heic: [/^....ftyp(heic|heix|hevc|hevx|mif1|msf1)/s.test(head), 'image/heic'],
        avif: [/^....ftyp(avi[fs]|mif1)/s.test(head), 'image/avif']
    };
    const format = types[extension === 'jpeg' ? 'jpg' : extension === 'tiff' ? 'tif' : extension];
    const type = extension === 'heif' ? [types.heic[0], 'image/heif'] : format;
    if (!type?.[0]) throw new Error('صيغة الملف غير مدعومة أو لا تطابق محتواه. اختر PDF أو DOCX أو ZIP أو صورة مدعومة.');
    // DOCX is a ZIP container. Check for the main document entry without extracting it.
    if (extension === 'docx') {
        const directory = await file.slice(-1048576).text();
        if (!directory.includes('word/document.xml') || directory.includes('vbaProject.bin')) {
            throw new Error('تعذّر التحقق من مستند Word. اختر ملف DOCX صالحًا بدون وحدات ماكرو.');
        }
    }
    const random = Array.from(crypto.getRandomValues(new Uint32Array(4)), n => n.toString(16).padStart(8, '0')).join('');
    return { fileName: 'research-' + random + '.' + extension, fileType: type[1] };
}

function toBase64(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result.split(',')[1]);
        reader.onerror = reader.onabort = () => reject(new Error('تعذّرت قراءة المرفق. أعد اختيار الملف.'));
        reader.readAsDataURL(file);
    });
}

fileInput.addEventListener('change', () => {
    const file = fileInput.files[0];
    field('fileNameDisplay').textContent = file ? 'تم اختيار: ' + file.name : 'لم يتم اختيار ملف';
    document.querySelector('.file-upload-wrapper').style.borderColor = file ? '#d4af37' : '#444';
});

function orderData() {
    const text = id => requestTools.sheetText(field(id).value);
    let notes = text('notes');
    if (isDiscountApplied) notes += '\n[ملاحظة النظام: العميل استخدم كود الخصم: ' + SECRET_CONFIG.code + ']';
    return {
        clientName: text('clientName'), phone: text('phone'),
        university: text('university'), department: text('university'),
        researchTitle: text('researchTitle'), serviceType: services.get(service.value),
        chapters: 4, isPractical: field('isPractical').checked ? 'نعم' : 'لا',
        deadline: field('deadline').value, expectedPrice: calculate(), notes,
        fileContent: '', fileType: '', fileName: ''
    };
}

form.addEventListener('submit', async event => {
    event.preventDefault();
    if (sending || field('orderWebsite').value) return;
    if (currentStep < 3) {
        if (validateStep(currentStep)) goToStep(currentStep + 1);
        return;
    }
    for (let i = 1; i <= 3; i++) if (!validateStep(i)) return;
    if (isDiscountApplied && !hasActivePromotion()) {
        field('couponInput').dispatchEvent(new Event('input'));
        statusLine.textContent = 'انتهى العرض. راجع السعر الجديد قبل تأكيد الطلب.';
        return;
    }
    sending = true;
    const data = orderData();
    const file = fileInput.files[0];
    const controls = [...form.elements, field('couponInput'), field('applyCoupon')];
    controls.forEach(node => node.disabled = true);
    field('loading').style.display = 'block';
    statusLine.textContent = '';
    try {
        if (file) {
            Object.assign(data, await attachmentInfo(file));
            data.fileContent = await toBase64(file);
        }
        let reason;
        if (!await requestTools.send(WEB_APP_URL, data, 120000, code => { reason = code; })) {
            const messages = new Map([
                ['coupon', 'لم يُقبل الخصم. راجع الكود أو امسحه وراجع السعر قبل تأكيد الطلب مجددًا.'],
                ['limited', 'بلغت الحد المؤقت للطلبات. تحقّق من طلباتك السابقة وانتظر عشر دقائق قبل المحاولة مجددًا.'],
                ['attachment', 'تعذّر حفظ المرفق. لم يُسجّل الطلب. تواصل مع الفريق إذا تكررت المشكلة.'],
                ['busy', 'الخادم مشغول حاليًا. لم يُسجّل الطلب، حاول لاحقًا.'],
                ['invalid', 'لم يُقبل الطلب. راجع بياناتك وموعد التسليم وصيغة الملف.']
            ]);
            statusLine.textContent = messages.get(reason) || 'تعذّر تأكيد استلام الطلب. بياناتك باقية في النموذج. تحقّق مع الفريق قبل إعادة الإرسال لتجنّب التكرار.';
            showNotification(messages.get(reason) || 'تعذّر تأكيد الطلب. تحقّق قبل إعادة الإرسال.', false);
            return;
        }
        form.reset();
        field('couponInput').value = '';
        field('couponInput').dispatchEvent(new Event('input'));
        fileInput.dispatchEvent(new Event('change'));
        goToStep(1);
        showNotification('تم استلام طلبك بنجاح! سنتواصل معك قريباً لتأكيد التفاصيل.');
    } catch (error) {
        goToStep(2);
        field('fileNameDisplay').textContent = error instanceof DOMException ? 'تعذّرت قراءة الملف. أعد اختياره.' : error.message;
        showNotification(field('fileNameDisplay').textContent, false);
    } finally {
        controls.forEach(node => node.disabled = false);
        field('loading').style.display = 'none';
        sending = false;
    }
});
