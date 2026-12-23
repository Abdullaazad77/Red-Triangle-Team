const canvas = document.getElementById('particles-canvas');
const ctx = canvas.getContext('2d');

canvas.width = window.innerWidth;
canvas.height = window.innerHeight;

let particlesArray = [];

// إعدادات الشبكة (ذكية: 100 نقطة للكمبيوتر و 40 فقط للهاتف لسرعة الأداء)

const maxDistance = 150; // المسافة التي يبدأ عندها رسم الخطوط
const colors = ['rgba(255, 0, 0, 0.7)', 'rgba(212, 175, 55, 0.5)', 'rgba(255, 50, 50, 0.4)'];

class Particle {
    constructor() {
        this.x = Math.random() * canvas.width;
        this.y = Math.random() * canvas.height;
        this.size = Math.random() * 2 + 1;
        this.speedX = (Math.random() * 0.6) - 0.3;
        this.speedY = (Math.random() * 0.6) - 0.3;
        this.color = colors[Math.floor(Math.random() * colors.length)];
    }

    update() {
        this.x += this.speedX;
        this.y += this.speedY;

        // ارتداد من الحواف لتبقى الشبكة متصلة داخل الشاشة
        if (this.x > canvas.width || this.x < 0) this.speedX = -this.speedX;
        if (this.y > canvas.height || this.y < 0) this.speedY = -this.speedY;
    }

    draw() {
        ctx.fillStyle = this.color;
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
        ctx.fill();
    }
}

function connect() {
    const limit = maxDistance * maxDistance;
    ctx.lineWidth = 1;
    for (let a = 0; a < particlesArray.length; a++) {
        for (let b = a + 1; b < particlesArray.length; b++) {
            // حساب المسافة بين الجزيئين باستخدام قانون فيثاغورس
            let dx = particlesArray[a].x - particlesArray[b].x;
            let dy = particlesArray[a].y - particlesArray[b].y;
            const squared = dx * dx + dy * dy;

            if (squared < limit) {
                const distance = Math.sqrt(squared);
                // جعل الشفافية تقل كلما زادت المسافة
                let opacity = 1 - (distance / maxDistance);
                ctx.strokeStyle = `rgba(212, 175, 55, ${opacity * 0.2})`; // لون ذهبي خفيف للخطوط
                ctx.beginPath();
                ctx.moveTo(particlesArray[a].x, particlesArray[a].y);
                ctx.lineTo(particlesArray[b].x, particlesArray[b].y);
                ctx.stroke();
            }
        }
    }
}

function init() {
    const numberOfParticles = window.innerWidth < 768 ? 40 : 100;
    particlesArray = [];
    for (let i = 0; i < numberOfParticles; i++) {
        particlesArray.push(new Particle());
    }
}

function animate() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    for (let i = 0; i < particlesArray.length; i++) {
        particlesArray[i].update();
        particlesArray[i].draw();
    }
    connect(); // استدعاء دالة التوصيل في كل إطار
    if (!motion.matches) frame = requestAnimationFrame(animate);
}

// تشغيل النظام
let frame;
const motion = matchMedia('(prefers-reduced-motion: reduce)');
motion.addEventListener('change', () => {
    cancelAnimationFrame(frame);
    animate();
});
init();
animate();

// ==========================================
// الحل الذكي لمنع التقطيع على شاشات الهواتف
// ==========================================

// حفظ العرض الأولي للشاشة
let cachedWidth = window.innerWidth;

window.addEventListener('resize', function () {
    const newWidth = window.innerWidth;
    const newHeight = window.innerHeight;

    // التحقق: هل تغير العرض الفعلي للشاشة؟ (تدوير الهاتف أو تغيير حجم نافذة اللابتوب)
    if (newWidth !== cachedWidth) {
        canvas.width = newWidth;
        canvas.height = newHeight;
        cachedWidth = newWidth; // تحديث العرض المحفوظ
        init(); // إعادة رسم الكرات من الصفر لأن العرض تغير
    } else if (newHeight !== canvas.height) {
        // إذا كان التغيير في الطول فقط (بسبب اختفاء شريط متصفح الهاتف عند التمرير)
        const ratio = newHeight / canvas.height;
        canvas.height = newHeight;
        particlesArray.forEach(p => p.y *= ratio);
        // لا يتم استدعاء init() لكي تستمر الكرات في السباحة بسلاسة تامة
    }
    if (motion.matches) animate();
});