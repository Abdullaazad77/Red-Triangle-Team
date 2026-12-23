const reviewText = text => globalThis.siteLocale?.t(text) ?? text;
/* =========================================
   نظام التعليقات والتصويت المرتبط بـ Google Sheets
   ========================================= */
const REVIEWS_API = "https://script.google.com/macros/s/AKfycbxB41oQvAQvJaWU4CiQf0yWgZGpxIcCYqlwTRwm_sQZnE6f1gzybJy54bjWva70ItjQ_g/exec";

document.addEventListener("DOMContentLoaded", () => {
    loadReviews();
    setupSlider();
    setupModal();
});

function normalizeReview(row) {
    if (!row || typeof row.name !== 'string' || typeof row.text !== 'string') return null;
    const count = value => {
        const n = Number(value);
        return Number.isSafeInteger(n) && n >= 0 ? n : 0;
    };
    const id = typeof row.id === 'number' || typeof row.id === 'string' ? String(row.id) : '';
    return {
        id: /^[\w:.+/@ -]{1,128}$/.test(id) ? id.trim() : '',
        name: row.name.slice(0, 150),
        role: typeof row.role === 'string' ? row.role.slice(0, 150) : '',
        text: row.text.slice(0, 5000),
        likes: count(row.likes),
        dislikes: count(row.dislikes),
        stars: Math.min(5, count(row.stars))
    };
}

function reviewCard(review) {
    const card = document.getElementById('reviewCard').content.firstElementChild.cloneNode(true);
    card.querySelector('p').textContent = '"' + review.text + '"';
    card.querySelector('.initials').textContent = Array.from(review.name).slice(0, 2).join('').toUpperCase();
    card.querySelector('h4').textContent = review.name;
    card.querySelector('.client-info span').textContent = review.role;
    for (let i = 0; i < 5; i++) {
        const star = document.createElement('i');
        star.className = i < review.stars ? 'bx bxs-star' : 'bx bx-star';
        card.querySelector('.stars').append(star);
    }
    for (const type of ['like', 'dislike']) {
        const button = card.querySelector('.' + type);
        button.querySelector('.count').textContent = review[type + 's'];
        button.disabled = !review.id;
        button.addEventListener('click', () => handleVote(review.id, type, button));
    }
    return card;
}

async function loadReviews() {
    const wrapper = document.getElementById('reviewsWrapper');
    const message = document.createElement('p');
    message.className = 'reviews-message';
    message.style.cssText = 'text-align:center; color:#888; width:100%';
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 30000);
    try {
        const response = await fetch(REVIEWS_API, {
            credentials: 'omit', referrerPolicy: 'no-referrer', signal: controller.signal, priority: 'low'
        });
        if (!response.ok) throw new Error();
        const rows = await response.json();
        const reviews = rows.map(normalizeReview).filter(Boolean);
        reviews.sort((a, b) => (b.likes - b.dislikes) - (a.likes - a.dislikes));
        if (reviews.length) {
            const cards = document.createDocumentFragment();
            for (const review of reviews) cards.append(reviewCard(review));
            wrapper.replaceChildren(cards);
            return;
        }
        message.textContent = reviewText('لا توجد تقييمات حالياً. كن أول من يقيّمنا!');
    } catch {
        message.style.color = '#ff0000';
        message.textContent = reviewText('حدث خطأ في تحميل التقييمات. يرجى المحاولة لاحقاً.');
    } finally {
        clearTimeout(timer);
    }
    wrapper.replaceChildren(message);
}

// These guards prevent double clicks even when browser storage is unavailable.
const votesInProgress = new Set();
const confirmedVotes = new Set();
async function handleVote(id, type, button) {
    if (!id || votesInProgress.has(id)) return;
    const key = 'voted_' + id;
    try {
        if (localStorage.getItem(key)) confirmedVotes.add(id);
    } catch { /* Storage disabled. */ }
    if (confirmedVotes.has(id)) {
        showNotification(reviewText('لقد قمت بالتصويت على هذا التعليق مسبقاً!'), false);
        return;
    }
    votesInProgress.add(id);
    const buttons = button.parentElement.querySelectorAll('button');
    buttons.forEach(node => node.disabled = true);
    try {
        let reason;
        const confirmed = await requestTools.send(REVIEWS_API, { action: 'vote', id, voteType: type }, 45000, code => { reason = code; });
        if (!confirmed) {
            const messages = new Map([
                ['unavailable', reviewText('التقييم غير متاح للتصويت حاليًا. حدّث الصفحة.')],
                ['busy', reviewText('الخادم مشغول. حاول لاحقًا.')],
                ['limited', reviewText('توجد تصويتات كثيرة على هذا التقييم. انتظر دقيقة وحاول مجددًا.')]
            ]);
            showNotification(messages.get(reason) || reviewText('تعذّر تأكيد التصويت. حدّث الصفحة للتحقق قبل تكراره.'), false);
            return;
        }
        confirmedVotes.add(id);
        try { localStorage.setItem(key, 'true'); } catch { /* In-memory guard still active. */ }
        const count = button.querySelector('.count');
        count.textContent = Number(count.textContent) + 1;
        button.style.color = type === 'like' ? '#00fa65' : '#ff0000';
    } finally {
        votesInProgress.delete(id);
        buttons.forEach(node => node.disabled = false);
    }
}

document.getElementById('addReviewForm').addEventListener('submit', async function (event) {
    event.preventDefault();
    const button = document.getElementById('submitRevBtn');
    if (button.disabled || document.getElementById('bot_catcher').value) return;
    const status = document.getElementById('reviewStatus');
    const fields = [...this.querySelectorAll('[required]')];
    const invalid = fields.find(field => !field.value.trim() ||
        (field.maxLength > 0 && field.value.length > field.maxLength) || !field.checkValidity());
    const stars = document.getElementById('revStars').value;
    if (invalid || !/^[1-5]$/.test(stars)) {
        status.textContent = reviewText('تحقّق من إدخال الاسم والصفة ونص التقييم وعدد النجوم.');
        invalid?.focus();
        return;
    }
    const data = {
        action: 'add_review',
        name: requestTools.sheetText(document.getElementById('revName').value),
        role: requestTools.sheetText(document.getElementById('revRole').value),
        stars,
        text: requestTools.sheetText(document.getElementById('revText').value)
    };
    status.textContent = '';
    button.textContent = reviewText('جاري الإرسال...');
    button.disabled = true;
    fields.forEach(field => field.disabled = true);
    try {
        let reason;
        if (await requestTools.send(REVIEWS_API, data, 45000, code => { reason = code; })) {
            showNotification(reviewText('تم إرسال تقييمك! سيتم عرضه بعد مراجعته.'));
            document.getElementById('reviewModal').classList.remove('show');
            this.reset();
        } else if (reason === 'limited') {
            status.textContent = reviewText('تلقّى الخادم محاولة مماثلة مؤخرًا. تحقّق منها قبل إعادة المحاولة بعد عشر دقائق.');
        } else if (reason === 'invalid') {
            status.textContent = reviewText('تحقّق من الاسم والصفة ونص التقييم واختر عدد النجوم من 1 إلى 5.');
        } else if (reason === 'busy') {
            status.textContent = reviewText('الخادم مشغول. احتفظنا بما كتبت في النموذج، حاول لاحقًا.');
        } else {
            status.textContent = reviewText('تعذّر تأكيد الاستلام. قد يكون التقييم قيد المراجعة، تحقّق قبل إعادة الإرسال.');
        }
    } finally {
        button.textContent = reviewText('إرسال التقييم للمراجعة');
        button.disabled = false;
        fields.forEach(field => field.disabled = false);
    }
});

function setupSlider() {
    const wrapper = document.getElementById('reviewsWrapper');
    document.addEventListener('site-language', () => {
        for (const type of ['like','dislike']) {
            const label = document.getElementById('reviewCard').content.querySelector('.' + type).getAttribute('aria-label');
            wrapper.querySelectorAll('.' + type).forEach(button => button.setAttribute('aria-label',label));
        }
    });
    document.getElementById('slideRight').addEventListener('click', () => wrapper.scrollBy({ left: 340, behavior: 'smooth' }));
    document.getElementById('slideLeft').addEventListener('click', () => wrapper.scrollBy({ left: -340, behavior: 'smooth' }));
}

function setupModal() {
    const modal = document.getElementById('reviewModal');
    document.getElementById('openReviewModal').addEventListener('click', () => modal.classList.add('show'));
    document.getElementById('closeReviewModal').addEventListener('click', () => modal.classList.remove('show'));
    modal.addEventListener('click', event => {
        if (event.target === modal) modal.classList.remove('show');
    });
}
