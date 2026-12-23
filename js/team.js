/* =========================================
   نظام الملف التعريفي الشامل لأعضاء الفريق
   ========================================= */
document.addEventListener('DOMContentLoaded', () => {
    const modal = document.getElementById('cvModal');

    // التعديل هنا: تحديد زر الإغلاق الموجود داخل الـ Modal الخاص بالـ CV فقط
    const closeBtn = modal.querySelector('.close-cv');

    const teamCards = document.querySelectorAll('.team-card');

    const cvImage = document.getElementById('cvImage');
    const cvName = document.getElementById('cvName');
    const cvRole = document.getElementById('cvRole');
    const cvExperience = document.getElementById('cvExperience');
    const cvProjects = document.getElementById('cvProjects');
    const cvCertificates = document.getElementById('cvCertificates');
    const cvTags = document.getElementById('cvTags');

    teamCards.forEach(card => {
        card.tabIndex = 0;
        card.setAttribute('role', 'button');
        card.setAttribute('aria-haspopup', 'dialog');
        card.addEventListener('keydown', event => {
            if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault();
                card.click();
            }
        });
        card.addEventListener('click', function () {
            // جلب البيانات من البطاقة
            const imgSrc = this.querySelector('img').src;
            const name = this.getAttribute('data-name');
            const role = this.getAttribute('data-role');
            const experience = this.getAttribute('data-experience');
            const projects = JSON.parse(this.getAttribute('data-projects') || "[]");
            const certs = JSON.parse(this.getAttribute('data-certs') || "[]");
            const tags = this.getAttribute('data-tags').split(',');

            // تعبئة البيانات
            cvImage.src = imgSrc;
            cvName.innerText = name;
            cvRole.innerText = role;
            cvExperience.innerText = experience;

            function renderList(container, values, isTag = false) {
                container.replaceChildren(...values.map(value => {
                    const node = document.createElement(isTag ? 'span' : 'li');
                    if (isTag) node.className = 'tech-tag';
                    node.textContent = String(value).trim();
                    return node;
                }));
            }
            renderList(cvProjects, projects);
            renderList(cvCertificates, certs);
            renderList(cvTags, tags, true);

            // إظهار النافذة
            modal.classList.add('show');
        });
    });

    // إغلاق النافذة عند الضغط على زر (X)
    closeBtn.addEventListener('click', () => {
        modal.classList.remove('show');
    });

    // إغلاق النافذة عند الضغط في أي مكان خارج البطاقة
    window.addEventListener('click', (e) => {
        if (e.target === modal) {
            modal.classList.remove('show');
        }
    });
});
