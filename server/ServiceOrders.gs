// Explicit, versioned form contract. Select codes are independent of page language.
const serviceOrders_ = {
    website: {name:'طلبات المواقع', fields:{
        websiteType: {label:'نوع الموقع', options:{"company":"موقع تعريفي لشركة أو فريق","store":"متجر إلكتروني","learning":"منصة تعليمية","system":"لوحة تحكم أو نظام ويب","portfolio":"موقع شخصي أو معرض أعمال","other":"أخرى"}},
        pagesCount: {label:'عدد الصفحات', minimum:1},
        websiteLanguage: {label:'لغات الموقع', options:{"arabic":"العربية","english":"الإنجليزية","bilingual":"العربية والإنجليزية","multilingual":"لغات أخرى"}},
        adminPanel: {label:'لوحة إدارة المحتوى', flag:true},
        registration: {label:'تسجيل المستخدمين', flag:true},
        payments: {label:'الدفع الإلكتروني', flag:true},
        hosting: {label:'النطاق والاستضافة', options:{"opt1":"أحتاج إلى نطاق واستضافة","opt2":"لدي نطاق فقط","opt3":"لدي نطاق واستضافة","opt4":"لم أحدد بعد"}},
        audience: {label:'الجمهور والهدف', max:200},
        contentReady: {label:'جاهزية المحتوى', options:{"opt1":"جميع المحتويات جاهزة","opt2":"بعض المحتويات جاهزة","opt3":"أحتاج إلى تجهيز المحتوى والهوية"}, optional:true},
        referenceSites: {label:'المواقع المرجعية', max:200, optional:true},
    }},
    app: {name:'طلبات التطبيقات', fields:{
        platform: {label:'نظام التشغيل', options:{"android":"Android","ios":"iOS","both":"Android و iOS","advice":"أحتاج إلى استشارة"}},
        screensCount: {label:'عدد الواجهات', minimum:1},
        backend: {label:'الخادم ولوحة الإدارة', options:{"server":"أحتاج إلى خادم ولوحة إدارة","existing":"لدي خادم أو API جاهز","none":"لا أحتاج إلى خادم","advice":"أحتاج إلى استشارة"}},
        database: {label:'إنشاء قاعدة بيانات', flag:true},
        notifications: {label:'إشعارات فورية', flag:true},
        maps: {label:'الخرائط وخدمات الموقع', flag:true},
        appType: {label:'مجال التطبيق', options:{"opt1":"متجر أو توصيل","opt2":"حجز ومواعيد","opt3":"تعليمي","opt4":"خدمات أو إدارة أعمال","opt5":"شبكة اجتماعية","opt6":"أخرى"}},
        designStatus: {label:'وضع التصميم', options:{"opt1":"أحتاج إلى تصميم واجهات وبرمجة","opt2":"لدي تصميم جاهز","opt3":"لدي تطبيق وأحتاج إلى تطويره"}},
        userRoles: {label:'المستخدمون', max:200},
        appLanguage: {label:'لغات التطبيق', options:{"opt1":"العربية","opt2":"الإنجليزية","opt3":"العربية والإنجليزية","opt4":"لغات أخرى"}},
        integrations: {label:'التكاملات', max:200, optional:true},
        publishing: {label:'النشر على المتاجر', options:{"opt1":"نعم، وأحتاج إلى المساعدة في حسابات النشر","opt2":"نعم، ولدي حسابات نشر","opt3":"لا، للاستخدام الداخلي أو التسليم فقط","opt4":"أحتاج إلى استشارة"}, optional:true},
    }},
    electronics: {name:'طلبات الإلكترونيات', fields:{
        deliverable: {label:'نوع التنفيذ', options:{"full":"تصميم وبرمجة وتنفيذ كامل","software":"برمجة فقط","circuit":"تصميم دائرة وتحديد المكونات","repair":"تطوير أو إصلاح مشروع موجود","consultation":"استشارة تقنية"}},
        controller: {label:'نوع المتحكم', options:{"arduino":"Arduino","esp32":"ESP32","esp8266":"ESP8266","stm32":"STM32","none":"بدون متحكم","other":"أخرى","advice":"أحتاج إلى استشارة"}},
        sensorCount: {label:'عدد المستشعرات', minimum:0},
        components: {label:'توفر القطع', options:{"all":"لا توجد مكونات وأحتاج إلى توفيرها","some":"لدي بعض المكونات","none":"جميع المكونات متوفرة"}},
        delivery: {label:'طريقة التسليم', options:{"files":"ملفات الكود والمخططات فقط","prototype":"نموذج عملي مع الكود والمخططات","advice":"أحددها مع الفريق"}},
        connectivity: {label:'الاتصال', options:{"offline":"لا يحتاج إلى اتصال","internet":"Wi-Fi أو إنترنت","bluetooth":"Bluetooth","gsm":"GSM أو شبكة الهاتف","other":"نوع آخر — أوضحه في التفاصيل","advice":"أحتاج إلى استشارة"}},
        companionApp: {label:'تطبيق مرافق للتحكم', flag:true},
        projectType: {label:'نوع المشروع', options:{"opt1":"إنترنت الأشياء","opt2":"أنظمة تحكم وحساسات","opt3":"تصميم دوائر إلكترونية","opt4":"روبوتات","opt5":"أخرى"}},
        availableParts: {label:'القطع المطلوبة أو المتوفرة', max:200, optional:true},
        powerSupply: {label:'مصدر الطاقة', options:{"opt1":"USB أو 5V","opt2":"بطارية","opt3":"مزود 12V أو 24V","opt4":"مصدر آخر — أوضحه في التفاصيل","opt5":"أحتاج إلى تحديده مع الفريق"}, optional:true},
        deliveryCity: {label:'مدينة التسليم', max:200, optional:true},
    }},
    game: {name:'طلبات الألعاب', fields:{
        gamePlatform: {label:'منصة اللعبة', options:{"opt1":"Android","opt2":"iOS","opt3":"Android و iOS","opt4":"الحاسوب","opt5":"متصفح الويب","opt6":"عدة منصات","opt7":"أحتاج إلى استشارة"}},
        genre: {label:'نوع اللعبة', options:{"opt1":"ألغاز وذكاء","opt2":"مغامرات","opt3":"أكشن","opt4":"محاكاة","opt5":"تعليمية","opt6":"أخرى"}},
        graphics: {label:'أسلوب الرسوم', options:{"opt1":"ثنائية الأبعاد","opt2":"ثلاثية الأبعاد","opt3":"مزيج من الاثنين","opt4":"أحتاج إلى استشارة"}},
        players: {label:'نمط اللعب', options:{"opt1":"لاعب واحد","opt2":"عدة لاعبين محليًا","opt3":"عدة لاعبين عبر الإنترنت","opt4":"فردي وجماعي","opt5":"أحتاج إلى استشارة"}},
        gameScope: {label:'نطاق التنفيذ', options:{"opt1":"نموذج أولي قابل للعب","opt2":"لعبة كاملة","opt3":"تطوير لعبة موجودة","opt4":"أحتاج إلى استشارة"}},
    }},
};

const commonServiceFields_ = {
    clientName:{label:'اسم العميل', max:150}, phone:{label:'الهاتف', max:25},
    organization:{label:'الجهة', max:150, optional:true}, projectName:{label:'اسم المشروع أو فكرته', max:200},
    requirements:{label:'المتطلبات', max:1500}, budget:{label:'الميزانية', max:150, optional:true},
    deadline:{label:'موعد التسليم', max:10, optional:true}
};

function serviceFields_(service) {
    return {...commonServiceFields_, ...serviceOrders_[service].fields};
}

function serviceHeaders_(service) {
    const labels = Object.values(serviceFields_(service)).map(field => field.label);
    return ['رقم الطلب','تاريخ الطلب بتوقيت بغداد','الحالة',...labels,'التكلفة التقديرية بالدينار','بصمة الطلب'];
}

function serviceBook_(settings) {
    if (!settings.SPREADSHEET_ID) throw new Error('شغّل setupOrders لتجهيز جدول الطلبات أولًا.');
    requirePrivate_(DriveApp.getFileById(settings.SPREADSHEET_ID), 'جدول الطلبات');
    return SpreadsheetApp.openById(settings.SPREADSHEET_ID);
}

function serviceSheet_(book, settings, service, setup) {
    const name = serviceOrders_[service].name;
    if (name === settings.SHEET_NAME) throw new Error('تعارض مع اسم ورقة البحوث.');
    const headers = serviceHeaders_(service);
    let sheet = book.getSheetByName(name);
    if (!sheet && setup) sheet = book.insertSheet(name);
    if (!sheet || sheet.getMaxColumns() < headers.length) throw new Error('تحقّق من الورقة وأعمدتها — ' + name);
    const range = sheet.getRange(1,1,1,headers.length);
    if (setup && sheet.getLastRow() === 0) {
        range.setValues([headers]).setFontWeight('bold').setBackground('#241b16').setFontColor('#f1cd68');
        sheet.setRightToLeft(true);
        sheet.setFrozenRows(1);
        sheet.setColumnWidths(1,headers.length,170);
        sheet.setColumnWidth(1,235);
        sheet.setColumnWidth(7,260);
        sheet.setColumnWidth(8,360);
        sheet.hideColumns(headers.length);
    } else if (range.getValues()[0].some((value,i)=>value !== headers[i])) {
        throw new Error('عناوين الأعمدة غير مطابقة. لم يتم تعديل البيانات في ورقة ' + name);
    }
    return sheet;
}

// Editor action only. The public endpoint never creates or renames tabs.
function setupServiceOrders() {
    const settings = PropertiesService.getScriptProperties().getProperties();
    const book = serviceBook_(settings);
    const lock = LockService.getScriptLock();
    lock.waitLock(30000);
    try {
        for (const key of Object.keys(serviceOrders_)) {
            serviceSheet_(book, settings, key, true);
            console.info('جاهزة — ' + serviceOrders_[key].name);
        }
        SpreadsheetApp.flush();
    } finally {
        lock.releaseLock();
    }
}

function readServiceOrder_(data, guard) {
    const {service, requestId, answers} = data;
    const owns = (obj, key) => Object.prototype.hasOwnProperty.call(obj, key);
    if (typeof service !== 'string' || !owns(serviceOrders_, service) ||
        typeof requestId !== 'string' || !/^RT-[0-9A-F]{20}$/.test(requestId) ||
        !answers || typeof answers !== 'object' || Array.isArray(answers) ||
        Object.keys(data).some(k=>!['action','service','requestId','answers'].includes(k))) guard.invalid();
    const fields = serviceFields_(service);
    if (Object.keys(answers).some(key => !owns(fields,key))) guard.invalid();
    const values = [], choices = {};
    let units = 0;
    for (const [key, spec] of Object.entries(fields)) {
        const value = answers[key];
        if (spec.flag) {
            if (typeof value !== 'boolean') guard.invalid();
            choices[key] = value;
            values.push(value ? 'نعم' : 'لا');
        } else if (spec.options) {
            if (value === '' && spec.optional) {
                values.push('');
                continue;
            }
            if (typeof value !== 'string' || !owns(spec.options,value)) guard.invalid();
            choices[key] = value;
            values.push(spec.options[value]);
        } else if (spec.minimum !== undefined) {
            const count = Number(value);
            if (typeof value !== 'string' || !value.trim() || !Number.isInteger(count) ||
                count < spec.minimum || count > 999) guard.invalid();
            units = count - spec.minimum;
            values.push(count);
        } else {
            const text = guard.text(value,spec.max,spec.optional);
            if (key !== 'requirements' && /[\r\n\u2028\u2029]/.test(text)) guard.invalid();
            // Store user-authored text literally, including leading zeros and formula prefixes.
            values.push(text && !text.startsWith("'=") ? "'" + text : text);
        }
    }
    const phone = answers.phone.replace(/[\s.-]/g,'').replace(/[٠-٩۰-۹]/g,c=>String(c.charCodeAt(0)&15));
    if (!/^\+?\d{7,15}$/.test(phone)) guard.invalid();
    const due = answers.deadline;
    if (due) {
        const date = Date.parse(due+'T00:00:00Z');
        if (!/^\d{4}-\d{2}-\d{2}$/.test(due) || !Number.isFinite(date) ||
            new Date(date).toISOString().slice(0,10)!==due ||
            due < Utilities.formatDate(new Date(),'Asia/Baghdad','yyyy-MM-dd')) guard.invalid();
    }
    const amount = service === 'game' ? 'بعد المراجعة' :
        Object.values(projectRates.calculate(service,choices,units)).reduce((sum,n)=>sum+n,0);
    const normalized = phone.replace(/^\+/,'').replace(/^00964(?=7\d{9}$)/,'964').replace(/^0(?=7\d{9}$)/,'964');
    guard.reserve('service-orders',normalized,6,600);
    const digest = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256,
        JSON.stringify([service,values]),Utilities.Charset.UTF_8);
    return {action:'service_order',service,requestId,values,amount,fingerprint:Utilities.base64EncodeWebSafe(digest)};
}

function saveServiceOrder_(data) {
    const {service,requestId,values,amount,fingerprint} = data;
    const settings = PropertiesService.getScriptProperties().getProperties();
    const lock = LockService.getScriptLock();
    if (!lock.tryLock(30000)) return RequestGuard.reply(false,'busy');
    let duplicate = false;
    let writing = false;
    try {
        const sheet = serviceSheet_(serviceBook_(settings), settings, service, false);
        const last = sheet.getLastRow();
        const existing = last > 1 && sheet.getRange(2,1,last-1,1).createTextFinder(requestId)
            .matchEntireCell(true).matchCase(true).findNext();
        if (existing) {
            if (sheet.getRange(existing.getRow(),serviceHeaders_(service).length).getValue() !== fingerprint)
                return RequestGuard.reply(false,'invalid');
            duplicate = true;
        } else {
            const timestamp = Utilities.formatDate(new Date(),'Asia/Baghdad','yyyy-MM-dd HH:mm:ss');
            writing = true;
            sheet.appendRow([requestId,timestamp,'جديد',...values,amount,fingerprint]);
            SpreadsheetApp.flush();
        }
    } catch {
        console.warn(writing ? 'SERVICE_WRITE_UNCONFIRMED' : 'SERVICE_SHEET_UNAVAILABLE');
        return RequestGuard.reply(false,writing ? 'unknown' : 'unavailable');
    } finally {
        lock.releaseLock();
    }
    if (!duplicate && settings.EMAIL_TO) {
        try {
            const name = serviceOrders_[service].name;
            MailApp.sendEmail(settings.EMAIL_TO,'طلب جديد — ' + name,
                'رقم الطلب ' + requestId + '\nراجع ورقة ' + name + ' في جدول الطلبات.');
        } catch { console.warn('SERVICE_SAVED_MAIL_FAILED'); }
    }
    return ContentService.createTextOutput(JSON.stringify({success:true,status:'success',requestId,service}))
        .setMimeType(ContentService.MimeType.JSON);
}
