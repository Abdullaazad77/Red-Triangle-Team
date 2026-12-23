'use strict';
const {chromium} = require('playwright');
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const root = path.resolve(__dirname,'..');
const headers = Object.fromEntries(require('../vercel.json').headers[0].headers.map(({key,value})=>[key,value]));
const origin = 'https://localhost';
const screenshots = process.argv.includes('--screenshots');
async function run() {
    const browser = await chromium.launch({channel:'chrome',headless:true});
    const errors = [], sent = [], bundles = [];
    try {
        const ctx = await browser.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true,serviceWorkers:'block'});
        const page = await ctx.newPage();
        page.setDefaultTimeout(9000);
        page.on('pageerror',e=>errors.push(e.message));
        page.on('console',m=>{if (/violates the following|content security policy/i.test(m.text())) errors.push(m.text());});
        await ctx.route('**/*', route=>{
            const req=route.request(), url=new URL(req.url());
            if(url.hostname==='script.google.com') {
                if(req.method()==='POST') sent.push(req.postDataJSON());
                return route.fulfill({headers:{'access-control-allow-origin':'*'},json:req.method()==='GET'?[]:{status:'success',success:true}});
            }
            if(url.origin!==origin) return route.abort();
            const file=path.resolve(root,'.'+url.pathname);
            if(!file.startsWith(root+path.sep) || !fs.existsSync(file)) {
                errors.push(url.pathname);
                return route.fulfill({status:404});
            }
            if(url.pathname.includes('/js/en/')) bundles.push(url.pathname);
            return route.fulfill({path:file,headers});
        });
        async function open(file,lang='en') {
            await page.goto(origin+'/'+file);
            await page.waitForSelector('html[lang='+lang+'][dir='+(lang==='en'?'ltr':'rtl')+']');
            await page.evaluate(()=>document.fonts.ready);
        }
        async function toggle(lang) {
            await page.tap('.language-switch');
            await page.waitForSelector('html[lang='+lang+']');
        }
        async function shot(name,sel) {
            if(!screenshots) return;
            const target=sel?page.locator(sel):page;
            await target.screenshot({path:path.join(__dirname,name+'.png'),animations:'disabled',scale:'css'});
        }
        await open('index.html','ar');
        assert.equal(bundles.length,0);
        await page.tap('.nav-toggle');
        await page.tap('#mainNav [href="#process"]');
        await page.waitForFunction(()=>Math.abs(document.querySelector('#process').getBoundingClientRect().top-84)<3);
        await page.tap('.process-controls [data-forward]');
        await page.locator('.process-steps button').nth(2).tap();
        await page.waitForFunction(()=>document.querySelector('#process-title span').textContent==='نعمل؟');
        await shot('process-ar','#process');
        await toggle('en');
        assert.equal(await page.textContent('#process article:not([hidden]) h3'),'Design & planning');
        assert.match(new URL(await page.getAttribute('.floating-whatsapp','href')).searchParams.get('text'),/^Hello/);
        await shot('process-en','#process');
        await page.locator('.process-controls [data-prev]').press('Enter');
        assert.equal(await page.textContent('#process article:not([hidden]) h3'),'Requirements');
        await page.locator('.process-steps button').last().tap();
        await page.tap('.process-controls a');
        await page.waitForURL('**/index.html#order-options');
        await page.waitForFunction(()=>document.querySelector('#order-options').getBoundingClientRect().top<120);
        await page.setViewportSize({width:1440,height:900});
        await page.locator('#process').scrollIntoViewIfNeeded();
        await shot('process-wide','#process');
        await page.setViewportSize({width:390,height:844});
        await page.emulateMedia({reducedMotion:'reduce'});
        await page.setViewportSize({width:390,height:844});
        await open('index.html');
        await page.locator('.team-card').first().tap();
        await page.waitForSelector('#cvModal.show');
        assert.equal(await page.innerText('#cvName'),'Azad');
        assert.doesNotMatch(await page.innerText('#cvModal'),/[\u0621-\u064a]/);
        await page.tap('#cvModal .close-cv');
        await page.tap('#openReviewModal');
        assert.match(await page.getAttribute('#revText','placeholder'),/experience/);
        await page.tap('#closeReviewModal');
        await toggle('ar');
        assert.equal(await page.textContent('#faq summary:first-of-type >> nth=0'),'كم يستغرق تنفيذ مشروعي؟');
        await toggle('en');
        const files=['index.html','404.html',...fs.readdirSync(path.join(root,'pages')).filter(f=>f.endsWith('.html')).map(f=>'pages/'+f)];
        for (const file of files) {
            await open(file);
            const leftovers=await page.evaluate(()=>{
                const result=[];
                for(const el of document.querySelectorAll('title,body *')){
                    if(el.matches('style,script,noscript,.language-switch')) continue;
                    for(const node of el.childNodes){
                        if(node.nodeType===3 && /[\u0621-\u064a]/.test(node.data)) result.push(node.data.trim().slice(0,65));
                    }
                    for(const a of ['placeholder','data-label','aria-label','alt','data-service']){
                        if(/[\u0621-\u064a]/.test(el.getAttribute(a)||'')) result.push(el.getAttribute(a));
                    }
                }
                return result;
            });
            if(leftovers.length) errors.push([file,leftovers]);
            if(file==='index.html') {
                await shot('home-en');
                await page.setViewportSize({width:1025,height:850});
                await shot('home-wide-en');
            }
            if(file==='pages/app-order.html') await shot('form-en');
            for(const width of [320,390,768,1025,1440]) {
                await page.setViewportSize({width,height:844});
                const layout=await page.evaluate(()=>({
                    width:document.documentElement.scrollWidth,
                    header:document.querySelector('.header')?.offsetHeight,
                    overflow:[...document.querySelectorAll('.header, .process-body, .form-step, .service-order-page .step-buttons, .container-form')].filter(el=>el.scrollWidth>el.clientWidth+2).map(el=>el.className)
                }));
                if(layout.width>width+1||layout.header>(width<=1024?74:100)||layout.overflow.length) errors.push([file,width,layout]);
            }
            await page.setViewportSize({width:390,height:844});
        }
        console.log('13 pages, English copy, persistence and layout',JSON.stringify(errors).slice(0,2000));
        await open('pages/order.html');
        await page.fill('#couponInput','RTT10');
        await page.tap('#applyCoupon');
        assert.match(await page.textContent('#couponMessage'),/no active discount/);
        await page.tap('[data-next="2"]');
        assert.match(await page.locator('#clientName').evaluate(el=>el.validationMessage),/Please fill/);
        await page.fill('#clientName','Research test');
        await page.fill('#phone','07700000000');
        await page.fill('#university','Test');
        await page.tap('[data-next="2"]');
        await page.fill('#researchTitle','Test');
        await page.selectOption('#serviceType','40000');
        await page.setInputFiles('#projectFile',{name:'example.pdf',mimeType:'application/pdf',buffer:Buffer.from('%PDF-1.7\n%%EOF')});
        await toggle('ar');
        assert.equal(await page.inputValue('#serviceType'),'40000');
        await toggle('en');
        assert.match(await page.textContent('#fileNameDisplay'),/Selected: example.pdf/);
        assert.match(await page.textContent('#priceValue'),/IQD 60,000/);
        await page.tap('[data-next="3"]');
        await page.fill('#deadline','2040-01-01');
        await page.tap('.submit-btn');
        await page.waitForSelector('#step1.active-step');
        assert.equal(sent.length,1);
        assert.equal(sent[0].serviceType,'كتابة بحث كامل (40 ألف)');
        assert.equal(sent[0].fileType,'application/pdf');
        for(const name of ['app','website','electronics','game']) {
            await open('pages/'+name+'-order.html');
            await page.fill('#clientName','الاسم الكامل');
            await page.fill('#phone','07700000000');
            await page.locator('[data-next]').first().tap();
            for (const input of await page.locator('.active-step input[required]:not([type=number]), .active-step textarea[required]').all()) await input.fill('My project');
            for (const select of await page.locator('.active-step select[required]').all()) await select.selectOption({index:1});
            await page.locator('[data-next]').last().tap();
            await page.tap('#prepareWhatsapp');
            const draft=async()=>new URL(await page.getAttribute('#whatsappRequest','href')).searchParams.get('text');
            assert.match(await draft(),/Full name: الاسم الكامل/);
            assert.ok(!/[\u0621-\u064a]/.test((await draft()).replace('الاسم الكامل','')));
            await toggle('ar');
            assert.match(await draft(),/الاسم الكامل: الاسم الكامل/);
            await toggle('en');
            assert.match(await page.textContent('#requestSummary'),/Full name/);
            assert.match(await draft(),/My project/);
        }
        assert.equal(sent.length,1);
        await toggle('ar');
        await open('index.html','ar');
        console.log('OK bilingual workflow, RTL reset, attachment, service contract, all drafts');
        assert.deepEqual(errors,[]);
    } finally { await browser.close(); }
}
run().catch(e=>{console.error(e); process.exitCode=1;});
