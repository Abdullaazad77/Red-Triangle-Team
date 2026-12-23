
// Google Apps Script V8. Shared input validation; the order endpoint is in Code.gs.
const RequestGuard = (() => {
    const maxFile = 10 * 1024 * 1024;
    const prices = new Map([
        ['كتابة بحث كامل (40 ألف)', 40000],
        ['إعادة صياغة كاملة لتجنب الاستلال (35 ألف)', 35000],
        ['كتابة أجزاء أو فصول معينة (25 ألف)', 25000],
        ['تعديل وترتيب وتنسيق فقط (5 آلاف)', 5000]
    ]);
    const invalid = (code = 'invalid') => {
        const error = new Error('Invalid request');
        error.reason = code;
        throw error;
    };
    function text(value, max, optional = false) {
        if (typeof value !== 'string' || value.length > max || /[\x00-\x08\x0b\x0c\x0e-\x1f]/.test(value)) invalid();
        const result = value.trim();
        if (!optional && !result) invalid();
        return result.startsWith('=') ? "'" + result : result;
    }

    // Best effort only. The cache may evict keys early. No raw customer data in keys.
    function reserve(scope, identifier, limit, seconds) {
        const digest = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, identifier, Utilities.Charset.UTF_8);
        const key = scope + ':' + Utilities.base64EncodeWebSafe(digest);
        const lock = LockService.getScriptLock();
        lock.waitLock(5000);
        try {
            const cache = CacheService.getScriptCache();
            const now = Date.now();
            const previous = JSON.parse(cache.get(key) || '[]').filter(t => t > now - seconds * 1000);
            if (previous.length >= limit) invalid('limited');
            cache.put(key, JSON.stringify([...previous, now]), seconds);
        } finally {
            lock.releaseLock();
        }
    }

    function attachment(d) {
        if (d.fileContent === '' && !d.fileName && !d.fileType) return {fileContent:'',fileName:'',fileType:''};
        const content = d.fileContent;
        const extension = /\.([a-z0-9]+)$/i.exec(text(d.fileName, 255));
        if (!extension || typeof content !== 'string' || !content.length ||
            content.length > 4 * Math.ceil(maxFile / 3) || content.length % 4 ||
            /[^a-zA-Z0-9+/=]/.test(content) || content.slice(0,-2).includes('=')) invalid();
        const ext = extension[1].toLowerCase();
        const bytes = Utilities.base64Decode(content);
        if (!bytes.length || bytes.length > maxFile) invalid();
        const head = String.fromCharCode(...bytes.slice(0,64).map(b => b & 255));
        const formats = [
            [['pdf'], 'application/pdf', /^%PDF-/],
            [['zip'], 'application/zip', /^PK(?:\x03\x04|\x05\x06)/],
            [['docx'], 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', /^PK\x03\x04/],
            [['jpg','jpeg'], 'image/jpeg', /^\xff\xd8\xff/],
            [['png'], 'image/png', /^\x89PNG\r\n\x1a\n/],
            [['gif'], 'image/gif', /^GIF8[79]a/],
            [['webp'], 'image/webp', /^RIFF[\s\S]{4}WEBP/],
            [['bmp'], 'image/bmp', /^BM/],
            [['tif','tiff'], 'image/tiff', /^(II\x2a\x00|MM\x00\x2a)/],
            [['heif','heic'], 'image/' + ext, /^[\s\S]{4}ftyp(heic|heix|hevc|hevx|mif1|msf1)/],
            [['avif'], 'image/avif', /^[\s\S]{4}ftyp(avi[fs]|mif1)/]
        ];
        const format = formats.find(([extensions,,pattern]) => extensions.includes(ext) && pattern.test(head));
        if (!format) invalid();
        if (ext === 'docx') {
            const directory = Utilities.newBlob(bytes.slice(-1048576)).getDataAsString('ISO-8859-1');
            if (!directory.includes('word/document.xml') || directory.includes('vbaProject.bin')) invalid();
        }
        return {fileContent:content, fileName:Utilities.getUuid() + '.' + ext, fileType:format[1], fileBytes:bytes};
    }

    function order(d) {
        const clientName = text(d.clientName,150);
        const university = text(d.university,250);
        const phone = text(d.phone,25);
        if (/[\r\n\u2028\u2029]/.test(clientName + phone)) invalid();
        const digits = phone.replace(/[\s().-]/g,'').replace(/[٠-٩۰-۹]/g, c => String(c.charCodeAt(0) & 15));
        const service = prices.get(d.serviceType);
        const deadline = text(d.deadline,10);
        const date = Date.parse(deadline + 'T00:00:00Z');
        const today = Utilities.formatDate(new Date(),'Asia/Baghdad','yyyy-MM-dd');
        if (!/^\+?[0-9]{7,15}$/.test(digits) || !service || !['نعم','لا'].includes(d.isPractical) ||
            !Number.isFinite(date) || new Date(date).toISOString().slice(0,10) !== deadline || deadline < today) invalid();
        let amount = 20000 + service + (d.isPractical === 'نعم' ? 40000 : 0);
        const days = (date - Date.parse(today + 'T00:00:00Z')) / 86400000;
        if (days > 0 && days <= 2) amount *= 1.5;
        else if (days > 2 && days <= 5) amount *= 1.2;

        // A public promotion only. The server owns the code, dates and percentage.
        let notes = text(d.notes,5200,true);
        const promo = /\[ملاحظة النظام: العميل استخدم كود الخصم: ([A-Za-z0-9_-]{1,64})\]$/.exec(notes);
        if (promo) {
            const config = PropertiesService.getScriptProperties();
            const percent = Number(config.getProperty('PUBLIC_PROMO_PERCENT'));
            const start = config.getProperty('PUBLIC_PROMO_FROM');
            const end = config.getProperty('PUBLIC_PROMO_UNTIL');
            const validDate = value => /^\d{4}-\d{2}-\d{2}$/.test(value) &&
                Number.isFinite(Date.parse(value)) && new Date(value).toISOString().slice(0,10) === value;
            if (promo[1] !== config.getProperty('PUBLIC_PROMO_CODE') || !(percent > 0 && percent <= 100) ||
                !validDate(start) || !validDate(end) || !(start <= today && today <= end)) invalid('coupon');
            amount -= amount * (percent / 100);
            notes = notes.slice(0,promo.index).trim() + '\n[خصم معتمد ' + percent + '%]';
        }
        const researchTitle = text(d.researchTitle,500);
        const number = digits.replace(/^\+/, '').replace(/^00964(?=7\d{9}$)/,'964').replace(/^0(?=7\d{9}$)/,'964');
        reserve('orders',number,3,600);
        return {
            clientName, phone, university, department:university, researchTitle, serviceType:d.serviceType, chapters:4,
            isPractical:d.isPractical, deadline, expectedPrice:Math.floor(amount).toLocaleString('en-US') + ' د.ع',
            notes, ...attachment(d)
        };
    }

    function review(d) {
        if (d.action === 'vote') {
            const id = Number.isSafeInteger(d.id) && d.id > 0 ? String(d.id) : text(d.id,128);
            if (!/^[a-zA-Z0-9_-]{1,128}$/.test(id) || !['like','dislike'].includes(d.voteType)) invalid();
            // No voter identity in the current contract. Limit bursts per review, not one vote globally.
            reserve('vote',id,60,60);
            return {action:'vote',id,voteType:d.voteType};
        }
        const stars = Number.isInteger(d.stars) ? String(d.stars) : d.stars;
        if (d.action !== 'add_review' || typeof stars !== 'string' || !/^[1-5]$/.test(stars)) invalid();
        const safe = (value, limit) => text(value, typeof value === 'string' && value.startsWith("'=") ? limit + 1 : limit);
        const data = {action:'add_review', name:safe(d.name,150), role:safe(d.role,150), text:safe(d.text,2500), stars};
        if (/[\r\n\u2028\u2029]/.test(data.name + data.role)) invalid();
        reserve('review',data.name + '\n' + data.text,1,600);
        return data;
    }

    function read(event, endpoint, readService) {
        const body = event && event.postData && event.postData.contents;
        const maximum = endpoint === 'orders' ? 4 * Math.ceil(maxFile / 3) + 65536 : 24000;
        if (typeof body !== 'string' || body.length > maximum) invalid();
        let d;
        try { d = JSON.parse(body); } catch { invalid(); }
        if (!d || typeof d !== 'object' || Array.isArray(d) || d.bot_catcher || d.orderWebsite) invalid();
        if (endpoint === 'orders' && d.action === 'service_order') {
            if (!readService || body.length > 24000) invalid();
            return readService(d, {text, invalid, reserve});
        }
        if (endpoint === 'orders' && d.action !== undefined) invalid();
        if (endpoint === 'orders') return order(d);
        if (endpoint === 'reviews') return review(d);
        invalid();
    }

    function reply(success, reason) {
        const body = success === true ? {status:'success', success:true} : {status:'error', success:false};
        if (!body.success && ['invalid','limited','coupon','unavailable','attachment','busy'].includes(reason)) body.reason = reason;
        return ContentService.createTextOutput(JSON.stringify(body))
            .setMimeType(ContentService.MimeType.JSON);
    }
    return {read, reply};
})();
