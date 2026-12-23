
// خادم البحوث وطلبات المشاريع. نسخة Orders-Ready.txt تشمل جميع الأجزاء المطلوبة.
// للتجهيز الأول، اترك ثوابت SHEET_NAME وEMAIL_TO وDRIVE_FOLDER_ID القديمة أعلى هذا الملف.
// شغّل setupOrders من المحرر ثم احذف الثوابت الثلاثة بعد نجاح التجهيز.

function doGet() {
    return ContentService.createTextOutput('الخادم يعمل بنجاح! (Red Triangle Server is Online).')
        .setMimeType(ContentService.MimeType.TEXT);
}

// Both editor actions resolve the same destinations. Never accept IDs from a request.
function orderSettings_(existing) {
    const active = existing.SPREADSHEET_ID ? null : SpreadsheetApp.getActiveSpreadsheet();
    return {
        SPREADSHEET_ID: existing.SPREADSHEET_ID || (active && active.getId()),
        SHEET_NAME: typeof SHEET_NAME === 'string' ? SHEET_NAME : existing.SHEET_NAME || 'Sheet1',
        EMAIL_TO: typeof EMAIL_TO === 'string' ? EMAIL_TO : existing.EMAIL_TO,
        DRIVE_FOLDER_ID: typeof DRIVE_FOLDER_ID === 'string' ? DRIVE_FOLDER_ID : existing.DRIVE_FOLDER_ID
    };
}

function setupOrders() {
    const props = PropertiesService.getScriptProperties();
    const settings = orderSettings_(props.getProperties());
    const target = orderTarget_(settings);
    orderFolder_(settings.DRIVE_FOLDER_ID);
    if (target.sheet.getMaxColumns() < 12) throw new Error('يلزم وجود الأعمدة A إلى L في الورقة.');
    props.setProperties(settings, false);
    console.info('تم التحقق من إعدادات الطلبات وحفظها. لم يتم إنشاء طلب أو إرسال بريد.');
}

function orderAccess_(item) {
    if (item.isTrashed()) return 'TRASHED';
    const access = item.getSharingAccess();
    // Compare the enum value, not the identity of a service wrapper.
    const value = String(access);
    const known = ['PRIVATE', 'ANYONE', 'ANYONE_WITH_LINK', 'DOMAIN', 'DOMAIN_WITH_LINK'];
    return known.includes(value) ? value : 'UNKNOWN';
}

// Read-only editor diagnostic. Do not expose names, full IDs, email or customer data.
function checkOrders() {
    const existing = PropertiesService.getScriptProperties().getProperties();
    const settings = orderSettings_(existing);
    function inspect(label, id, source, open) {
        if (!id) {
            console.info(label + ' MISSING_ID');
            return;
        }
        const suffix = /^[a-zA-Z0-9_-]{10,}$/.test(id) ? ' ...' + id.slice(-5) : '';
        let state;
        try { state = orderAccess_(open(id)); }
        catch { state = 'ACCESS_ERROR'; }
        console.info(label + ' ' + state + ' [' + source + ']' + suffix);
    }
    inspect('SHEET', settings.SPREADSHEET_ID, existing.SPREADSHEET_ID ? 'property' : 'bound',
        id => DriveApp.getFileById(id));
    inspect('FOLDER', settings.DRIVE_FOLDER_ID, typeof DRIVE_FOLDER_ID === 'string' ? 'constant' : 'property',
        id => DriveApp.getFolderById(id));
    if (existing.DRIVE_FOLDER_ID && settings.DRIVE_FOLDER_ID !== existing.DRIVE_FOLDER_ID) {
        console.warn('FOLDER_ID_MISMATCH — ثابت DRIVE_FOLDER_ID يختلف عن الخاصية المحفوظة. يستخدم التجهيز الثابت.');
    }
}

function requirePrivate_(item, label) {
    const access = orderAccess_(item);
    if (access === 'TRASHED') {
        throw new Error(label + ' في المهملات. استعده أو حدّد وجهة أخرى ثم أعد تشغيل setupOrders.');
    }
    if (access === 'UNKNOWN') throw new Error(label + ' — تعذّر تحديد نوع المشاركة. شغّل checkOrders للتحقق.');
    if (access !== 'PRIVATE') {
        const level = access.startsWith('DOMAIN') ? 'المشاركة تشمل نطاق المؤسسة.' : 'الوصول العام غير حصري.';
        throw new Error(label + ' — ' + access + ' — ' + level + ' راجع المعرّف والمجلد الأب ثم اختر «حصري» في «الوصول العام».');
    }
}

function orderFolder_(id) {
    let folder;
    try { folder = DriveApp.getFolderById(id); }
    catch { throw new Error('تعذّر فتح مجلد المرفقات. راجع DRIVE_FOLDER_ID وصلاحية حساب التنفيذ.'); }
    requirePrivate_(folder, 'مجلد المرفقات (DRIVE_FOLDER_ID)');
    return folder;
}

function orderTarget_(settings) {
    if (!settings.SPREADSHEET_ID) throw new Error('عيّن SPREADSHEET_ID في خصائص النص البرمجي أو شغّل التجهيز من مشروع مرتبط بجدول الطلبات.');
    if (!settings.DRIVE_FOLDER_ID || !settings.SHEET_NAME ||
        !/^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(settings.EMAIL_TO || '')) {
        throw new Error('تحقّق من اسم الورقة ومجلد المرفقات وبريد التنبيهات في إعدادات المشروع.');
    }
    let spreadsheetFile;
    try { spreadsheetFile = DriveApp.getFileById(settings.SPREADSHEET_ID); }
    catch { throw new Error('تعذّر فتح جدول الطلبات. راجع SPREADSHEET_ID وصلاحية حساب التنفيذ.'); }
    requirePrivate_(spreadsheetFile, 'جدول الطلبات (SPREADSHEET_ID)');
    const sheet = SpreadsheetApp.openById(settings.SPREADSHEET_ID).getSheetByName(settings.SHEET_NAME);
    if (!sheet) throw new Error('لم يتم العثور على ورقة الطلبات. راجع SHEET_NAME.');
    return {sheet, email:settings.EMAIL_TO, folderId:settings.DRIVE_FOLDER_ID};
}

// Short-lived best-effort idempotency for lost responses. No raw form contents in cache.
function orderKey_(data) {
    const sha = Utilities.DigestAlgorithm.SHA_256;
    const attachment = data.fileBytes ?
        Utilities.base64EncodeWebSafe(Utilities.computeDigest(sha, data.fileBytes)) : '';
    const summary = JSON.stringify([data.clientName, data.phone, data.university, data.researchTitle,
        data.serviceType, data.isPractical, data.deadline, data.expectedPrice, data.notes, attachment]);
    return 'saved:' + Utilities.base64EncodeWebSafe(Utilities.computeDigest(sha, summary, Utilities.Charset.UTF_8));
}

function saveOrder_(target, data, key) {
    // RequestGuard releases its separate rate-limit lock before this function is called.
    const lock = LockService.getScriptLock();
    if (!lock.tryLock(30000)) return {reason:'busy'};
    let file;
    let writeStarted = false;
    try {
        const cache = CacheService.getScriptCache();
        if (cache.get(key)) return {duplicate:true};
        let fileUrl = 'لا يوجد ملف مرفق';
        if (data.fileBytes) {
            const folder = orderFolder_(target.folderId);
            file = folder.createFile(Utilities.newBlob(data.fileBytes, data.fileType, data.fileName));
            requirePrivate_(file, 'الملف المرفق');
            fileUrl = file.getUrl();
            if (!fileUrl) throw new Error('Missing file URL');
        }
        const timestamp = Utilities.formatDate(new Date(), 'Asia/Baghdad', 'yyyy-MM-dd HH:mm:ss');
        // The phone column is plain text to retain initial zeros and international prefixes.
        const row = [timestamp, data.clientName, "'" + data.phone, data.university, data.department,
            data.researchTitle, data.serviceType, data.chapters, data.deadline, data.expectedPrice,
            data.notes, fileUrl];
        writeStarted = true;
        target.sheet.appendRow(row);
        SpreadsheetApp.flush();
        try {
            cache.put(key, '1', 600);
        } catch {
            console.warn('ORDER_CACHE_UNAVAILABLE');
        }
        return {fileUrl};
    } catch {
        // After a write starts the result can be ambiguous. Do not trash a possibly linked file.
        if (file && !writeStarted) {
            try { file.setTrashed(true); } catch { console.warn('ORDER_ATTACHMENT_CLEANUP_REQUIRED'); }
        }
        if (writeStarted) console.warn('ORDER_WRITE_UNCONFIRMED_CHECK_SHEET_AND_FOLDER');
        return {reason:writeStarted ? 'unknown' : 'attachment'};
    } finally {
        lock.releaseLock();
    }
}

function doPost(e) {
    try {
        const data = RequestGuard.read(e, 'orders', readServiceOrder_);
        if (data.action === 'service_order') return saveServiceOrder_(data);
        const target = orderTarget_(PropertiesService.getScriptProperties().getProperties());
        const saved = saveOrder_(target, data, orderKey_(data));
        if (saved.reason) return RequestGuard.reply(false, saved.reason);
        if (!saved.duplicate) {
            try {
                const subject = '🚀 طلب جديد من: ' + data.clientName;
                const body = [
                    'تفاصيل الطلب الجديد', '',
                    'الاسم: ' + data.clientName,
                    'نوع الخدمة: ' + data.serviceType,
                    'الجانب العملي: ' + data.isPractical,
                    'السعر التقديري: ' + data.expectedPrice,
                    'رابط الملف: ' + saved.fileUrl, '',
                    'يرجى مراجعة جدول البيانات للتفاصيل الكاملة.'
                ].join('\n');
                MailApp.sendEmail(target.email, subject, body);
            } catch {
                // The order is committed. A notification failure must not prompt resubmission.
                console.warn('ORDER_SAVED_MAIL_FAILED');
            }
        }
        return RequestGuard.reply(true);
    } catch (error) {
        if (!error.reason) console.warn('ORDER_PROCESSING_FAILED');
        return RequestGuard.reply(false, error.reason);
    }
}
