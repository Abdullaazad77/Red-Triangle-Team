
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const crypto = require('node:crypto');
const read = file => fs.readFileSync(path.resolve(__dirname, '..', file), 'utf8');

function serverContext(properties = {}) {
    const cache = new Map();
    const ctx = {
        CacheService: {getScriptCache: () => ({get:k => cache.get(k),put:(k,v) => cache.set(k,v)})},
        LockService: {getScriptLock: () => ({waitLock(){}, releaseLock(){}})},
        PropertiesService: {getScriptProperties: () => ({getProperty:k => properties[k]})},
        Utilities: {
            DigestAlgorithm:{SHA_256:'sha256'},Charset:{UTF_8:'utf8'},
            computeDigest: (algo,data) => crypto.createHash(algo).update(Array.isArray(data) ? Buffer.from(data) : data).digest(),
            base64EncodeWebSafe: bytes => bytes.toString('base64url'),
            base64Decode: data => Array.from(Buffer.from(data,'base64')),
            newBlob: bytes => ({getDataAsString: () => Buffer.from(bytes).toString('latin1')}),
            getUuid: () => 'random-id',
            formatDate: () => '2030-01-01'
        }
    };
    return ctx;
}
function server(properties = {}) {
    const guard = vm.runInNewContext(read('server/RequestGuard.gs') + '\nRequestGuard',serverContext(properties));
    return (endpoint, data) => guard.read({postData:{contents:JSON.stringify(data)}},endpoint);
}
const base = {
    clientName:'اختبار',university:'الجامعة',phone:'٠٧٧٠٠٠٠٠٠٠٠',researchTitle:'البحث',
    serviceType:'كتابة بحث كامل (40 ألف)',isPractical:'لا',deadline:'2030-01-10',
    notes:'=example',expectedPrice:'0',fileContent:'',fileName:'',fileType:''
};
test('authoritative estimate, dates, field allowlist, Sheets text and order limits', () => {
    const submit = server();
    const data = submit('orders',{...base,admin:true});
    assert.equal(data.notes,"'=example");
    assert.equal(data.admin,undefined);
    assert.equal(data.expectedPrice,'60,000 د.ع');
    assert.throws(() => submit('orders',{...base,deadline:'2030-02-31'}));
    assert.equal(submit('orders',{...base,isPractical:'نعم',deadline:'2030-01-02'}).expectedPrice,'150,000 د.ع');
    assert.equal(submit('orders',{...base,deadline:'2030-01-06'}).expectedPrice,'72,000 د.ع');
    assert.throws(() => submit('orders',{...base,phone:'07700000000'}));
});
test('server-controlled promotion required even when client sends a discount note', () => {
    const coupon = {...base,notes:'[ملاحظة النظام: العميل استخدم كود الخصم: TEST]'};
    assert.throws(() => server()('orders',coupon));
    const submit = server({PUBLIC_PROMO_PERCENT:'20', PUBLIC_PROMO_CODE:'TEST',PUBLIC_PROMO_FROM:'2029-01-01',PUBLIC_PROMO_UNTIL:'2030-01-02'});
    assert.equal(submit('orders',coupon).expectedPrice,'48,000 د.ع');
});
test('optional file, size, signatures, archive type, MIME and randomized storage names', () => {
    const upload = (fileName,bytes) => server()('orders',{...base,fileName,fileContent:Buffer.from(bytes).toString('base64')});
    assert.throws(() => upload('a.png','wrong'));
    assert.throws(() => upload('a.docx','PK\x03\x04'));
    assert.throws(() => upload('a.pdf',Buffer.alloc(10*1024*1024+1)));
    assert.equal(upload('source.pdf','%PDF-1.7').fileName,'random-id.pdf');
    assert.equal(upload('document.docx','PK\x03\x04word/document.xml').fileType,'application/vnd.openxmlformats-officedocument.wordprocessingml.document');
    assert.equal(upload('data.zip','PK\x03\x04').fileType,'application/zip');
});
test('review moderation fields, repeated review guard and vote inputs', () => {
    const submit = server();
    const data = {action:'add_review',name:'test',role:'developer',text:'مراجعة',stars:'4',approved:true};
    assert.equal(submit('reviews',data).approved,undefined);
    assert.throws(() => submit('reviews',data));
    assert.throws(() => submit('reviews',{...data,text:'test',stars:'6'}));
    assert.throws(() => submit('reviews',{action:'vote',voteType:'other',id:'abc'}));
    assert.equal(submit('reviews',{action:'vote',voteType:'like',id:'abc'}).id,'abc');
});
test('no false success or retries when Google responses are ambiguous', async () => {
    for (const [ok,body,expected] of [[false,'{"success":true}',false],[true,'{}',false],[true,'ok',true],
        [true,'{"success":false,"result":"success"}',false],[true,'{"status":"success"}',true],
        [true,'{"ok":true}',true],[true,'<html>',false],[true,'',false]]) {
        let requests = 0;
        const tools = vm.runInNewContext(read('js/requests.js') + '\nrequestTools',{
            AbortController,setTimeout,clearTimeout,fetch:async () => {
                requests++;
                return {ok,text:async () => body};
            }
        });
        assert.equal(await tools.send('mock',{}),expected);
        assert.equal(requests,1);
    }
});
test('CSP, no inline scripts or event attributes, analytics isolation, SRI and external links', () => {
    const policy = require('../vercel.json').headers[0].headers.find(h => h.key === 'Content-Security-Policy').value;
    assert.match(policy,/frame-ancestors 'none'/);
    assert.doesNotMatch(policy,/script-src[^;]*'unsafe-/);
    for (const file of ['index.html','404.html',...fs.readdirSync(path.resolve(__dirname,'../pages')).filter(f=>f.endsWith('.html')).map(f=>'pages/'+f)]) {
        const html = read(file);
        assert.doesNotMatch(html,/\son\w+\s*=|anti-inspect|<script(?![^>]*(src=|application\/ld\+json))/i);
        assert.doesNotMatch(html,/target="_blank"(?! rel="noopener noreferrer")/);
        if (html.includes('boxicons.min.css')) assert.match(html,/integrity="sha384-[^"]+" crossorigin="anonymous"/);
        if (file.endsWith('order.html')) assert.doesNotMatch(html,/clarity\.ms|googletagmanager|analytics.js/);
    }
});

// End-to-end Apps Script simulation, including the script configuration migration.
function ordersApp(options = {}) {
    const settings = {...options.settings};
    const calls = {mails:[], rows:[], files:[], logs:[], info:[], flushed:false, lock:false};
    const ctx = serverContext(settings);
    const item = type => ({
        isTrashed: () => options.trashed === type,
        getSharingAccess: () => {
            if (options.unreadable === type) throw new Error('private identifier');
            const level = options.shared === type ? options.level || 'ANYONE_WITH_LINK' : 'PRIVATE';
            return options.wrapped ? {toString:()=>level} : level;
        }
    });
    const sheet = {
        getMaxColumns: () => 20,
        appendRow(row) {
            if (options.writeFails) throw new Error('private database error');
            calls.rows.push(Array.from(row));
        }
    };
    const folder = {
        ...item('folder'),
        createFile(blob) {
            if (options.uploadFails) throw new Error('private upload error');
            calls.files.push(blob);
            return {...item('file'), getUrl:()=>'https://drive.test/private', setTrashed:()=>calls.cleaned=true};
        }
    };
    ctx.Utilities.newBlob = (bytes,type,name) => ({bytes,type,name});
    ctx.PropertiesService.getScriptProperties = () => ({
        getProperty:k => settings[k], getProperties:()=>({...settings}),
        setProperties:values => Object.assign(settings,values)
    });
    ctx.LockService.getScriptLock = () => ({
        waitLock() { assert.equal(calls.lock,false); calls.lock=true; },
        tryLock() { if (options.busy) return false; this.waitLock(); return true; },
        releaseLock() { calls.lock=false; }
    });
    ctx.SpreadsheetApp = {
        getActiveSpreadsheet:()=>({getId:()=> 'test-id'}),
        openById:id => ({getSheetByName:name => id==='test-id' && name==='Sheet1' ? sheet : null}),
        flush() { calls.flushed=calls.lock; if (options.flushFails) throw new Error('private error'); }
    };
    ctx.DriveApp = {Access:{PRIVATE:'PRIVATE', DOMAIN:'DOMAIN', DOMAIN_WITH_LINK:'DOMAIN_WITH_LINK'},getFileById:()=>item('sheet'),getFolderById:()=>folder};
    ctx.MailApp = {sendEmail(...args) {
        assert.equal(calls.lock,false);
        assert.ok(calls.flushed);
        calls.mails.push(args);
        if (options.mailFails) throw new Error('private mail error');
    }};
    ctx.ContentService = {
        MimeType:{JSON:'json',TEXT:'text'},
        createTextOutput:body => ({setMimeType:type=>type==='json'?JSON.parse(body):body})
    };
    ctx.console = {info:line=>calls.info.push(line),warn:line=>calls.logs.push(line)};
    const oldSettings = "const SHEET_NAME='Sheet1', EMAIL_TO='team@example.org', DRIVE_FOLDER_ID='folder';\n";
    const bundle = read('server/Orders-Ready.txt');
    const normalize = text => text.trim().replace(/\r\n/g,'\n');
    assert.equal(normalize(bundle), ['server/Code.gs','server/RequestGuard.gs','server/ServiceOrders.gs','js/project-rates.js'].map(name=>normalize(read(name))).join('\n\n'));
    const migration = {...ctx};
    vm.runInNewContext(oldSettings + bundle, migration);
    if (options.inspectOnly) {
        migration.checkOrders();
        return {calls,settings};
    }
    migration.setupOrders();
    vm.runInNewContext(bundle,ctx);
    ctx.SpreadsheetApp.getActiveSpreadsheet = () => { throw new Error('No active spreadsheet'); };
    ctx.setupOrders();
    return {calls,settings,health:ctx.doGet,submit:data=>ctx.doPost({postData:{contents:JSON.stringify(data)}})};
}
const withFile = {...base,fileName:'original.pdf',fileType:'text/plain',fileContent:Buffer.from('%PDF-1.7').toString('base64')};
test('migrates settings once and preserves A-L including phone, estimate and secure URL', () => {
    const app = ordersApp();
    assert.equal(app.settings.SPREADSHEET_ID,'test-id');
    assert.equal(app.settings.DRIVE_FOLDER_ID,'folder');
    assert.equal(app.calls.rows.length,0);
    assert.match(app.health(),/Online/);
    assert.deepEqual(app.submit(withFile),{status:'success',success:true});
    const {rows,mails,files} = app.calls;
    assert.equal(files[0].type,'application/pdf');
    assert.equal(files[0].name,'random-id.pdf');
    assert.equal(rows[0].length,12);
    assert.deepEqual(rows[0].slice(1),[base.clientName,"'"+base.phone,base.university,base.university,
        base.researchTitle,base.serviceType,4,base.deadline,'60,000 د.ع',"'=example",'https://drive.test/private']);
    assert.equal(mails[0][0],'team@example.org');
    assert.match(mails[0][2],/drive.test/);
    assert.equal(app.submit({...withFile,fileName:'another.pdf'}).success,true);
    assert.equal(files.length,1);
    assert.equal(rows.length,1);
    assert.equal(mails.length,1);
    assert.equal(app.calls.lock,false);
});
test('mail outage does not turn a committed order into failure', () => {
    const app=ordersApp({mailFails:true});
    assert.equal(app.submit(base).status,'success');
    assert.equal(app.calls.rows[0][11],'لا يوجد ملف مرفق');
    assert.deepEqual(app.calls.logs,['ORDER_SAVED_MAIL_FAILED']);
    assert.equal(app.calls.lock,false);
});
test('order setup identifies the affected Drive item and distinguishes sharing from trash', () => {
    assert.throws(()=>ordersApp({shared:'folder'}), /مجلد المرفقات.*الوصول العام/);
    assert.throws(()=>ordersApp({shared:'sheet'}), /جدول الطلبات.*الوصول العام/);
    assert.throws(()=>ordersApp({shared:'folder',level:'DOMAIN_WITH_LINK'}), /مجلد المرفقات.*المؤسسة/);
    assert.throws(()=>ordersApp({trashed:'folder'}), /مجلد المرفقات.*المهملات/);
    assert.throws(()=>ordersApp({trashed:'sheet'}), /جدول الطلبات.*المهملات/);
});
test('order access handles distinct enum wrappers, fails closed for public, domain and unknown access', () => {
    const app = ordersApp({wrapped:true});
    assert.equal(app.submit(withFile).success,true);
    for (const level of ['ANYONE','ANYONE_WITH_LINK','DOMAIN','DOMAIN_WITH_LINK','UNRECOGNIZED']) {
        assert.throws(()=>ordersApp({wrapped:true,shared:'folder',level}), /مجلد المرفقات/);
    }
});
test('checkOrders inspects both targets without changing configuration or revealing private details', () => {
    const settings={SPREADSHEET_ID:'test-spreadsheet-12345',DRIVE_FOLDER_ID:'different-folder'};
    const app=ordersApp({inspectOnly:true,settings,unreadable:'sheet',shared:'folder'});
    assert.deepEqual(app.settings,settings);
    assert.deepEqual(app.calls.info,['SHEET ACCESS_ERROR [property] ...12345','FOLDER ANYONE_WITH_LINK [constant]']);
    assert.match(app.calls.logs[0],/^FOLDER_ID_MISMATCH/);
    assert.doesNotMatch(JSON.stringify(app.calls),/private identifier|test-spreadsheet|different-folder|team@example/);
    assert.equal(app.calls.rows.length+app.calls.files.length+app.calls.mails.length,0);
    assert.deepEqual(ordersApp({inspectOnly:true,wrapped:true}).calls.info,['SHEET PRIVATE [bound]','FOLDER PRIVATE [constant]']);
});
test('storage permissions and failures fail closed without exposing diagnostics', () => {
    for (const failure of [{shared:'file'},{uploadFails:true},{writeFails:true},{flushFails:true},{busy:true}]) {
        const app = ordersApp(failure);
        const result = app.submit(withFile);
        assert.equal(result.success,false);
        assert.doesNotMatch(JSON.stringify(result),/private|drive.test/);
        assert.equal(app.calls.lock,false);
        assert.equal(app.calls.mails.length,0);
        assert.equal(app.calls.rows.length,failure.flushFails ? 1 : 0);
        if (failure.shared) assert.ok(app.calls.cleaned);
        if (failure.flushFails) assert.ok(!app.calls.cleaned);
    }
});
test('rejects expired promotion, bad name and invalid type before any writes', () => {
    const app=ordersApp();
    Object.assign(app.settings,{PUBLIC_PROMO_CODE:'OLD', PUBLIC_PROMO_FROM:'2024-05-01',PUBLIC_PROMO_UNTIL:'2024-12-31',PUBLIC_PROMO_PERCENT:'50'});
    assert.equal(app.submit({...base,notes:'[ملاحظة النظام: العميل استخدم كود الخصم: OLD]'}).reason,'coupon');
    assert.equal(app.submit({...base,clientName:'name\nextra'}).reason,'invalid');
    assert.equal(app.submit({...withFile,fileName:'wrong.png'}).reason,'invalid');
    assert.equal(app.calls.rows.length + app.calls.mails.length + app.calls.files.length,0);
});

function reviewsApp(rows = [], options = {}) {
    const settings = {REVIEWS_EMAIL_TO:'team@example.org',...options.settings};
    const ctx = serverContext(settings);
    const calls = {mail:[], warnings:[], info:[], locked:false, flush:0, writes:0};
    const sheet = {
        getLastRow:()=> rows.length + 1,
        getLastColumn:()=> options.columns ?? 9,
        getParent:()=>({getUrl:()=> 'https://docs.test/reviews'}),
        getRange(row, column, count, width) {
            return {
                getValues() {
                    if (options.readFails) throw new Error('private content');
                    assert.deepEqual([row,column,count,width],[2,1,rows.length,9]);
                    return rows.map(r=>r.slice(0,width));
                },
                setValue(value) {
                    assert.equal(calls.locked,true);
                    rows[row-2][column-1]=value;
                    calls.writes++;
                }
            };
        },
        appendRow(row) {
            assert.equal(calls.locked,true);
            if (options.writeFails) throw new Error('do not disclose private diagnostics');
            rows.push(Array.from(row));
            calls.writes++;
        }
    };
    ctx.PropertiesService.getScriptProperties=()=>({
        getProperties:()=>({...settings}),
        setProperties:values=>Object.assign(settings,values)
    });
    ctx.SpreadsheetApp = {
        getActiveSpreadsheet:()=>({getId:()=> 'review-sheet'}),
        openById:id=>{
            if (id!=='review-sheet') throw new Error('private identifier ' + id);
            return {getSheetByName:name=>name==='Sheet1' ? sheet : null};
        },
        flush() {
            assert.equal(calls.locked,true);
            calls.flush++;
            if (options.flushFails) throw new Error('private write failure');
        }
    };
    ctx.LockService.getScriptLock = () => ({
        waitLock() { assert.equal(calls.locked,false); calls.locked=true; },
        tryLock() { if (options.busy) return false; this.waitLock(); return true; },
        releaseLock() { calls.locked=false; }
    });
    ctx.MailApp = {sendEmail(...args) {
        assert.equal(calls.locked,false);
        assert.ok(calls.flush);
        calls.mail.push(args);
        if (options.mailFails) throw new Error('private mail error');
    }};
    ctx.ContentService = {MimeType:{JSON:'json'},createTextOutput:body=>({setMimeType:()=>JSON.parse(body)})};
    ctx.console = {warn:warning=>calls.warnings.push(warning),info:message=>calls.info.push(message)};
    const normalize = text=>text.trim().replace(/\r\n/g,'\n');
    const bundle=read('server/Reviews-Ready.txt');
    assert.equal(normalize(bundle),normalize(read('server/Reviews.gs'))+'\n\n'+normalize(read('server/RequestGuard.gs')));
    vm.runInNewContext(bundle,ctx);
    if (!options.skipSetup) ctx.setupReviews();
    ctx.SpreadsheetApp.getActiveSpreadsheet = ()=>{ throw new Error('No active spreadsheet'); };
    return {rows,settings,calls,get:ctx.doGet,check:ctx.checkReviews,raw:ctx.doPost,submit:data=>ctx.doPost({postData:{contents:JSON.stringify(data)}})};
}
test('reviews: editor diagnostics isolate failures, hide private details and never mutate the sheet', () => {
    const options = {skipSetup:true};
    const app = reviewsApp([[1,'','Name','Role','private content',5,0,0,'Approved']],options);
    const checkError = code => {
        assert.throws(app.check,new RegExp('REVIEWS_' + code + ' '));
        assert.deepEqual(app.get(),{status:'error',success:false,reason:'unavailable'});
        assert.match(app.calls.warnings.at(-1),new RegExp('^REVIEWS_' + code + ' '));
        assert.doesNotMatch(app.calls.warnings.at(-1),/private|team@example/);
    };
    checkError('SETUP');
    app.settings.REVIEWS_SPREADSHEET_ID='https://docs.test/private';
    app.settings.REVIEWS_SHEET_NAME='Sheet1';
    checkError('ID');
    app.settings.REVIEWS_SPREADSHEET_ID='private-id';
    checkError('OPEN');
    app.settings.REVIEWS_SPREADSHEET_ID='review-sheet';
    app.settings.REVIEWS_SHEET_NAME='private-tab';
    checkError('TAB');
    app.settings.REVIEWS_SHEET_NAME='Sheet1';
    options.columns=8;
    checkError('COLUMNS');
    options.columns=9;
    options.readFails=true;
    checkError('READ');
    options.readFails=false;
    app.check();
    assert.match(app.calls.info.at(-1),/^REVIEWS_READ_OK/);
    assert.equal(app.calls.writes+app.calls.mail.length,0);
});
const sampleReview = { action:'add_review',name:'اختبار',role:'طالب',text:'مراجعة',stars:'5' };
const sampleVote = {action:'vote',id:'random-id',voteType:'like'};
test('reviews: client cannot self-approve, private new row and manual publication', () => {
    const app=reviewsApp();
    assert.deepEqual(app.get(),[]);
    assert.equal(app.settings.REVIEWS_SPREADSHEET_ID,'review-sheet');
    assert.deepEqual(app.submit({...sampleReview, status:'Approved',likes:100,dislikes:10, id:'client-id'}),{status:'success',success:true});
    const row=app.rows[0];
    assert.deepEqual(row,['random-id','2030-01-01','اختبار','طالب','مراجعة',5,0,0,'Pending']);
    assert.deepEqual(app.get(),[]);
    assert.equal(app.calls.mail[0][0],'team@example.org');
    assert.match(app.calls.mail[0][2],/docs.test\/reviews/);
    assert.ok(!app.calls.mail[0][2].includes('اختبار'));
    assert.equal(app.submit(sampleVote).success,false);
    assert.equal(row[6],0);
    row[8]='Approved';
    assert.equal(app.get().length,1);
    assert.equal(app.submit(sampleVote).success,true);
    assert.equal(app.submit({...sampleVote,voteType:'dislike'}).success,true);
    assert.deepEqual(row.slice(6,8),[1,1]);
    assert.equal(app.get()[0].likes,1);
    row[8]='Rejected';
    assert.deepEqual(app.get(),[]);
    assert.equal(app.submit(sampleVote).success,false);
    assert.equal(app.calls.locked,false);
    assert.equal(app.calls.flush,3);
    assert.equal(app.calls.mail.length,1);
});
test('reviews: legacy numeric IDs and string stars, approved only, no extra columns or edit access', () => {
    const old = [1711111111111,'1/2/2024','Ali','student','text','4',4,1,'Approved','internal'];
    const app = reviewsApp([old,...['Pending','Rejected','','approved','Approved '].map((v,i)=>[i+2,...old.slice(1,8),v])]);
    assert.deepEqual(app.get(),[{id:'1711111111111',date:'1/2/2024',name:'Ali',role:'student',text:'text',stars:4,likes:4,dislikes:1}]);
    assert.equal(app.submit({...sampleVote,id:String(old[0])}).success,true);
    assert.equal(app.submit({...sampleVote,id:old[0],voteType:'dislike'}).success,true);
    assert.deepEqual(old.slice(6,8),[5,2]);
    assert.equal(app.submit({...sampleVote,id:'missing'}).success,false);
    assert.equal(app.submit({...sampleVote,id:old[0],voteType:'unknown'}).success,false);
    app.rows.push([...old]);
    assert.equal(app.submit({...sampleVote,id:old[0]}).success,false);
    assert.equal(app.calls.writes,2);
});
test('reviews: safe inputs, duplicate throttling, mail faults, malformed requests and configuration', () => {
    assert.throws(()=>reviewsApp([],{columns:8}));
    assert.throws(()=>reviewsApp([],{settings:{DRIVE_FOLDER_ID:'orders'}}));
    assert.throws(()=>reviewsApp([],{settings:{REVIEWS_EMAIL_TO:''}}));
    const app=reviewsApp([],{mailFails:true});
    assert.equal(app.raw({postData:{contents:'invalid'}}).success,false);
    for (const invalid of [{stars:0},{stars:6},{stars:[4]},{name:'  '},{role:'A\nB'},{text:'x'.repeat(2501)},{action:'moderate'}]) {
        assert.equal(app.submit({...sampleReview,...invalid}).success,false);
    }
    assert.equal(app.calls.writes,0);
    const review={...sampleReview,text:'=example',stars:3};
    assert.equal(app.submit(review).success,true);
    assert.equal(app.rows[0][4],"'=example");
    assert.equal(app.submit(review).reason,'limited');
    assert.equal(app.calls.writes,1);
    assert.deepEqual(app.calls.warnings,['REVIEW_SAVED_MAIL_FAILED']);
    assert.equal(app.calls.locked,false);
});
test('reviews: no success or notification after lock contention, write or flush failure', () => {
    for (const options of [{busy:true},{writeFails:true},{flushFails:true}]) {
        const app=reviewsApp([],options);
        const result=app.submit(sampleReview);
        assert.equal(result.success,false);
        assert.doesNotMatch(JSON.stringify(result),/private|team@example/);
        assert.equal(app.calls.locked,false);
        assert.equal(app.calls.mail.length,0);
    }
});
