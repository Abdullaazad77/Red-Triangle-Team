
// دالة إظهار الإشعارات الاحترافية
// دالة إظهار الإشعارات الاحترافية (محدثة)
let toastTimeout;
function showNotification(message, isSuccess = true, orderSaved = false) {
    const toast = document.getElementById('cyberToast');
    const msgElement = document.getElementById('toastMessage');
    toast.querySelector('.order-seal')?.remove();
    const icon = toast.querySelector('.toast-icon > i');
    icon.hidden = orderSaved;
    if (orderSaved) document.dispatchEvent(new Event('order-saved'));

    // تغيير النص
    msgElement.innerText = message;

    // تغيير الشكل بناءً على هوية المثلث الأحمر
    if (isSuccess) {
        toast.style.borderColor = '#d4af37'; /* اللون الذهبي للنجاح */
        toast.style.boxShadow = '0 5px 20px rgba(212, 175, 55, 0.2)';
        icon.className = 'bx bx-check-shield';
        icon.style.color = '#d4af37';
    } else {
        toast.style.borderColor = '#ff0000'; /* اللون الأحمر للخطأ */
        toast.style.boxShadow = '0 5px 20px rgba(255, 0, 0, 0.2)';
        icon.className = 'bx bx-error-circle';
        icon.style.color = '#ff0000';
    }

    // إظهار الإشعار
    toast.classList.add('show');

    // إتاحة وقت إضافي لقراءة تأكيد الطلب.
    clearTimeout(toastTimeout);
    toastTimeout = setTimeout(() => {
        toast.classList.remove('show');
    }, orderSaved ? 4600 : 2500);
}

// دالة إظهار رسالة "قريباً"
function comingSoon(e) {
    e.preventDefault();
    showNotification("هذه الخدمة سوف تتاح قريباً، جاري العمل عليها حالياً.\nيمكنك التواصل مع الفريق للطلب المباشر عبر الواتساب أو التليجرام.");
}

/* =========================================
   إعدادات كود الخصم السري (Easter Egg)
   ========================================= */
const SECRET_CONFIG = {
    word: "red",              // الكلمة السرية
    discount: "50%",          // نسبة الخصم
    code: "RTT10",            // كود الخصم
    startDate: "2024-05-01",  // تاريخ البداية
    endDate: "2024-12-31"     // تاريخ الانتهاء
};

function todayInBaghdad() {
    return new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Baghdad' }).format(new Date());
}

function hasActivePromotion() {
    const today = todayInBaghdad();
    return SECRET_CONFIG.startDate <= today && today <= SECRET_CONFIG.endDate;
}

let inputBuffer = "";

// مراقبة ضغطات المفاتيح في الصفحة
document.addEventListener('keydown', (e) => {
    if (e.target.isContentEditable || e.target.closest?.('input, select, textarea')) {
        inputBuffer = '';
        return;
    }
    inputBuffer += e.key.toLowerCase();

    if (inputBuffer.length > SECRET_CONFIG.word.length) {
        inputBuffer = inputBuffer.slice(-SECRET_CONFIG.word.length);
    }

    if (inputBuffer === SECRET_CONFIG.word) {
        if (hasActivePromotion()) showSecretTerminal();
        inputBuffer = ""; // تصفير الذاكرة بعد النجاح
    }
});

// دالة لتوليد صوت "نجاح/تنبيه" تقني باستخدام Web Audio API (بدون ملفات خارجية)
function playHackerSound() {
    try {
        const AudioContext = window.AudioContext || window.webkitAudioContext;
        const ctx = new AudioContext();

        // النغمة الأولى
        const osc1 = ctx.createOscillator();
        const gain1 = ctx.createGain();
        osc1.type = 'sine';
        osc1.frequency.setValueAtTime(880, ctx.currentTime); // نغمة عالية
        gain1.gain.setValueAtTime(0, ctx.currentTime);
        gain1.gain.linearRampToValueAtTime(0.3, ctx.currentTime + 0.05);
        gain1.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.2);
        osc1.connect(gain1);
        gain1.connect(ctx.destination);
        osc1.start();
        osc1.stop(ctx.currentTime + 0.2);

        // النغمة الثانية (تأتي بعدها مباشرة لتشكيل صوت تنبيه مبهج)
        setTimeout(() => {
            const osc2 = ctx.createOscillator();
            const gain2 = ctx.createGain();
            osc2.type = 'sine';
            osc2.frequency.setValueAtTime(1760, ctx.currentTime); // نغمة أعلى
            gain2.gain.setValueAtTime(0, ctx.currentTime);
            gain2.gain.linearRampToValueAtTime(0.3, ctx.currentTime + 0.05);
            gain2.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.4);
            osc2.connect(gain2);
            gain2.connect(ctx.destination);
            osc2.start();
            osc2.stop(ctx.currentTime + 0.4);
        }, 150);
    } catch (e) {
        console.log("الصوت غير مدعوم في هذا المتصفح");
    }
}

function showSecretTerminal() {
    // 1. تشغيل صوت النجاح
    playHackerSound();

    // 2. إضافة ستايل الحركات (Animations) برمجياً
    if (!document.getElementById('secret-animations')) {
        const style = document.createElement('style');
        style.id = 'secret-animations';
        style.innerHTML = `
            @keyframes fadeInBg { from { opacity: 0; backdrop-filter: blur(0px); } to { opacity: 1; backdrop-filter: blur(8px); } }
            @keyframes popInModal { 0% { opacity: 0; transform: translate(-50%, -40%) scale(0.8); } 70% { transform: translate(-50%, -50%) scale(1.05); } 100% { opacity: 1; transform: translate(-50%, -50%) scale(1); } }
            .glow-text { text-shadow: 0 0 10px rgba(255,0,0,0.8), 0 0 20px rgba(255,0,0,0.6); }
        `;
        document.head.appendChild(style);
    }

    // 3. إنشاء الخلفية الضبابية (Overlay)
    const overlay = document.createElement('div');
    overlay.id = "secret-overlay";
    overlay.style.cssText = `
        position: fixed; top: 0; left: 0; width: 100%; height: 100%;
        background: rgba(0, 0, 0, 0.7); z-index: 9998;
        animation: fadeInBg 0.4s ease forwards;
    `;

    // 4. إنشاء واجهة التنبيه الفخمة
    const terminal = document.createElement('div');
    terminal.id = "secret-modal";
    terminal.style.cssText = `
        position: fixed; top: 50%; left: 50%; transform: translate(-50%, -50%);
        width: 90%; max-width: 500px; background: linear-gradient(145deg, #0a0a0a, #111);
        color: #d4af37; padding: 40px 30px; border: 2px solid #ff0000; border-radius: 20px;
        z-index: 9999; box-shadow: 0 0 40px rgba(255, 0, 0, 0.4), inset 0 0 20px rgba(255, 0, 0, 0.1);
        text-align: center; direction: rtl; line-height: 1.8;
        animation: popInModal 0.6s cubic-bezier(0.175, 0.885, 0.32, 1.275) forwards;
    `;

    terminal.innerHTML = `
        <span class="terminal-logo" aria-hidden="true"></span>
        <h2 class="glow-text" style='color: #ff0000; margin-bottom: 20px; font-size: 32px; letter-spacing: 1px;'>تهانينا! لقد اكتشفت السر</h2>
        
        <p style='font-size: 19px; color: #f5f5f5;'>بسبب كتابتك لتسلسل النص <span style="color:#ff0000; font-weight:800; font-size: 22px; text-transform: uppercase;">${SECRET_CONFIG.word}</span> حصلت على خصم <span style="color:#ff0000; font-weight:800; font-size: 22px;">${SECRET_CONFIG.discount}</span> على طلبك!</p>
        
        <div style="margin: 25px 0;">
            <p style='font-size: 16px; color: #d4af37; margin-bottom: 8px;'>عند الطلب، أدخل هذا الكود في حقل الملاحظات:</p>
            <div style="background: rgba(0,0,0,0.8); border: 2px dashed #ff0000; border-radius: 10px; padding: 15px; font-size: 28px; font-weight: 900; color: #ff0000; letter-spacing: 4px; box-shadow: inset 0 0 15px rgba(255,0,0,0.2);">
                ${SECRET_CONFIG.code}
            </div>
        </div>
        
        <p style="font-size: 14px; color: #888; border-top: 1px solid #333; padding-top: 15px;">
            * هذا الكود صالح للاستخدام من <br> <span style="color:#d4af37">${SECRET_CONFIG.startDate}</span> إلى <span style="color:#d4af37">${SECRET_CONFIG.endDate}</span>.
        </p>
        
        <button type="button" style="margin-top: 25px; padding: 12px 40px; background: #ff0000; color: #fff; border: none; border-radius: 30px; font-weight: 800; cursor: pointer; font-size: 18px; transition: all 0.3s ease; box-shadow: 0 5px 15px rgba(255,0,0,0.4);">
            استلام الجائزة وإغلاق
        </button>
    `;

    // إضافة تأثير hover لزر الإغلاق
    const btn = terminal.querySelector('button');
    btn.addEventListener('click', () => { overlay.remove(); terminal.remove(); });
    btn.onmouseover = () => { btn.style.transform = 'scale(1.05)'; btn.style.boxShadow = '0 8px 25px rgba(255,0,0,0.6)'; };
    btn.onmouseout = () => { btn.style.transform = 'scale(1)'; btn.style.boxShadow = '0 5px 15px rgba(255,0,0,0.4)'; };

    document.body.appendChild(overlay);
    document.body.appendChild(terminal);
}
