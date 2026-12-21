
// خادم التقييمات فقط. يحتوي ملف Reviews-Ready.txt على دوال الحماية أيضًا.
// عيّن REVIEWS_EMAIL_TO في خصائص المشروع ثم شغّل setupReviews من المحرّر.
// قبل نشر الإصدار راجع الصفوف القديمة التي تحمل Approved في العمود I.

function setupReviews() {
    const props = PropertiesService.getScriptProperties();
    const settings = props.getProperties();
    if (settings.DRIVE_FOLDER_ID) throw new Error('تحقّق من أنك تعمل في مشروع التقييمات المنفصل عن البحوث.');
    const active = settings.REVIEWS_SPREADSHEET_ID ? null : SpreadsheetApp.getActiveSpreadsheet();
    const id = (settings.REVIEWS_SPREADSHEET_ID || (active && active.getId()) || '').trim();
    if (!id) throw new Error('عيّن REVIEWS_SPREADSHEET_ID في خصائص المشروع لجدول التقييمات.');
    const name = settings.REVIEWS_SHEET_NAME || 'Sheet1';
    const connection = {REVIEWS_SPREADSHEET_ID:id, REVIEWS_SHEET_NAME:name};
    testReviewRead_(connection);
    reviewMailbox_(settings);
    props.setProperties(connection, false);
    console.info('تم ربط جدول التقييمات. راجع حالة Approved في العمود I قبل نشر الإصدار.');
}

function reviewMailbox_(settings) {
    const email = (settings.REVIEWS_EMAIL_TO || '').trim();
    if (!/^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(email)) {
        throw new Error('أضف بريد إشعارات التقييمات في خاصية REVIEWS_EMAIL_TO.');
    }
    return email;
}

// Keep diagnostics in the editor. Never log exceptions from Google or cell values.
const REVIEW_ERRORS = {
    PROJECT: 'افتح مشروع التقييمات المنفصل عن مشروع البحوث.',
    SETUP: 'شغّل setupReviews أولًا. تحقّق من REVIEWS_SPREADSHEET_ID وREVIEWS_SHEET_NAME في خصائص المشروع.',
    ID: 'ضع معرّف الجدول وحده في REVIEWS_SPREADSHEET_ID، وهو الجزء بين /d/ و/edit في الرابط.',
    OPEN: 'تعذّر فتح الجدول. راجع المعرّف وصلاحية حساب التنفيذ وأذونات Google Sheets.',
    TAB: 'لم يتم العثور على التبويب. طابق REVIEWS_SHEET_NAME مع الاسم أسفل الجدول، مثل Sheet1.',
    COLUMNS: 'تأكّد من وجود صف عناوين التقييمات في الأعمدة A إلى I ومن اختيار الورقة الصحيحة.',
    READ: 'تعذّرت قراءة الصفوف. تحقّق من أذونات الجدول وحدود خدمة Google Sheets وأعد المحاولة.',
    OUTPUT: 'تعذّر تجهيز رد التقييمات. راجع تنسيقات البيانات وحجم الجدول.'
};

function reviewProblem_(code) {
    const error = new Error('REVIEWS_' + code + ' — ' + REVIEW_ERRORS[code]);
    error.reviewCode = code;
    throw error;
}

function reviewSheet_(settings) {
    if (settings.DRIVE_FOLDER_ID) reviewProblem_('PROJECT');
    const id = settings.REVIEWS_SPREADSHEET_ID;
    if (!id || !settings.REVIEWS_SHEET_NAME) reviewProblem_('SETUP');
    if (!/^[A-Za-z0-9_-]+$/.test(id)) reviewProblem_('ID');
    let sheet;
    try {
        sheet = SpreadsheetApp.openById(id).getSheetByName(settings.REVIEWS_SHEET_NAME);
    } catch { reviewProblem_('OPEN'); }
    if (!sheet) reviewProblem_('TAB');
    if (sheet.getLastRow() < 1 || sheet.getLastColumn() < 9) reviewProblem_('COLUMNS');
    return sheet;
}

function reviewRows_(sheet) {
    const count = sheet.getLastRow() - 1;
    return count > 0 ? sheet.getRange(2, 1, count, 9).getValues() : [];
}

function reviewCount_(value) {
    const count = Number(value);
    return Number.isSafeInteger(count) && count >= 0 ? count : 0;
}

function publicReview_(row) {
    if (row[8] !== 'Approved') return null;
    const id = String(row[0]);
    const stars = Number(row[5]);
    if (!/^[a-zA-Z0-9_-]{1,128}$/.test(id) || !Number.isInteger(stars) || stars < 1 || stars > 5) return null;
    return {
        id, date:row[1] instanceof Date ? Utilities.formatDate(row[1], 'Asia/Baghdad', 'yyyy-MM-dd') : String(row[1]),
        name:String(row[2]).slice(0,150), role:String(row[3]).slice(0,150), text:String(row[4]).slice(0,5000),
        stars, likes:reviewCount_(row[6]), dislikes:reviewCount_(row[7])
    };
}

function readPublicReviews_(settings) {
    const sheet = reviewSheet_(settings);
    let rows;
    try { rows = reviewRows_(sheet); } catch { reviewProblem_('READ'); }
    try { return JSON.stringify(rows.map(publicReview_).filter(Boolean)); }
    catch { reviewProblem_('OUTPUT'); }
}

function testReviewRead_(settings) {
    try { readPublicReviews_(settings); }
    catch (error) { reviewProblem_(error.reviewCode || 'READ'); }
}

// Read-only editor check. Does not change properties, write rows or send email.
function checkReviews() {
    testReviewRead_(PropertiesService.getScriptProperties().getProperties());
    console.info('REVIEWS_READ_OK — نجحت قراءة جدول التقييمات وتجهيز الرد.');
}

function doGet() {
    try {
        const body = readPublicReviews_(PropertiesService.getScriptProperties().getProperties());
        return ContentService.createTextOutput(body).setMimeType(ContentService.MimeType.JSON);
    } catch (error) {
        const code = error.reviewCode || 'READ';
        console.warn('REVIEWS_' + code + ' — ' + REVIEW_ERRORS[code]);
        return RequestGuard.reply(false, 'unavailable');
    }
}

function recordReviewVote_(sheet, req) {
    // Resolve both the old timestamp IDs and the new UUIDs under the write lock.
    const rows = reviewRows_(sheet);
    const index = rows.findIndex(row => String(row[0]) === req.id);
    if (index < 0 || !publicReview_(rows[index]) ||
        rows.some((row, i) => i !== index && String(row[0]) === req.id)) return false;
    const column = req.voteType === 'like' ? 7 : 8;
    const current = Number(rows[index][column - 1]);
    if (!Number.isSafeInteger(current) || current < 0 || current >= Number.MAX_SAFE_INTEGER) return false;
    sheet.getRange(index + 2, column).setValue(current + 1);
    return true;
}

function saveReviewChange_(sheet, req) {
    const lock = LockService.getScriptLock();
    if (!lock.tryLock(10000)) return 'busy';
    try {
        if (req.action === 'vote') {
            if (!recordReviewVote_(sheet, req)) return 'unavailable';
        } else {
            const date = Utilities.formatDate(new Date(), 'Asia/Baghdad', 'yyyy-MM-dd');
            sheet.appendRow([Utilities.getUuid(), date, req.name, req.role, req.text, Number(req.stars), 0, 0, 'Pending']);
        }
        SpreadsheetApp.flush();
        return null;
    } finally {
        lock.releaseLock();
    }
}

function doPost(e) {
    try {
        const req = RequestGuard.read(e, 'reviews');
        const settings = PropertiesService.getScriptProperties().getProperties();
        const sheet = reviewSheet_(settings);
        const email = req.action === 'add_review' ? reviewMailbox_(settings) : null;
        const reason = saveReviewChange_(sheet, req);
        if (reason) return RequestGuard.reply(false, reason);
        if (email) {
            try {
                const message = [
                    'تم حفظ تقييم جديد بانتظار المراجعة.',
                    'النجوم: ' + req.stars + ' من 5',
                    'راجع التقييم في جدول التقييمات ثم غيّر العمود I من Pending إلى Approved لنشره.',
                    'رابط الجدول: ' + sheet.getParent().getUrl()
                ].join('\n');
                MailApp.sendEmail(email, 'المثلث الأحمر | تقييم جديد بانتظار مراجعتك', message);
            } catch {
                console.warn('REVIEW_SAVED_MAIL_FAILED');
            }
        }
        return RequestGuard.reply(true);
    } catch (error) {
        if (!error.reason) console.warn('REVIEW_PROCESSING_FAILED');
        return RequestGuard.reply(false, error.reason);
    }
}
