
'use strict';
// Run with Playwright on NODE_PATH and a local Chrome installation.
// All network requests (including Google and analytics) are intercepted.
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {pathToFileURL} = require('node:url');
const dir = path.resolve(__dirname, '..');
const origin = 'https://localhost';
const policy = Object.fromEntries(require('../vercel.json').headers[0].headers.map(({key,value}) => [key,value]));
const failure = [];
const sent = [];
let reply = {status:'success'};
async function run() {
    const browser = await chromium.launch({ channel: 'chrome', headless: true });
    try {
        const context = await browser.newContext({serviceWorkers:'block'});
        const page = await context.newPage();
        page.setDefaultTimeout(5000);
        page.on('pageerror', e => failure.push(e.message));
        page.on('console', msg => {
            if (/content security policy|refused to|violates the following|uncaught/i.test(msg.text())) failure.push(msg.text());
        });
        await context.route('**/*', async route => {
            const req = route.request();
            const url = new URL(req.url());
            if (url.protocol === 'file:' && url.href.startsWith(pathToFileURL(dir + path.sep).href)) return route.continue();
            if (url.origin === origin) {
                const file = path.resolve(dir, '.' + decodeURIComponent(url.pathname));
                if (!file.startsWith(dir + path.sep) || !fs.existsSync(file)) return route.fulfill({status:404});
                return route.fulfill({path:file, headers:policy});
            }
            if (url.hostname === 'script.google.com') {
                const headers = {'access-control-allow-origin':'*'};
                if (req.method() === 'GET') return route.fulfill({headers, json:[
                    {id:'abc-42',name:'<b>Test</b>',role:'client',text:'<i>text</i>',likes:2,dislikes:1,stars:5},
                    {id:'<invalid>',name:'test',role:'user',text:'text',likes:'unknown',dislikes:-1,stars:10}
                ]});
                assert.equal(req.method(), 'POST');
                sent.push(JSON.parse(req.postData()));
                return route.fulfill({headers, json:reply});
            }
            if (req.method() !== 'GET' || url.hostname === 'wa.me') failure.push('Unexpected outbound request');
            if (page.url().includes('order.html') && /googletagmanager|clarity\.ms/.test(url.hostname)) failure.push('Analytics loaded on order page');
            return route.abort();
        });
        const open = async pathname => {
            await page.goto(origin + '/' + pathname);
            assert.deepEqual(failure, []);
        };
        await open('index.html');
        await page.waitForSelector('.hero-mark.assembling');
        await page.waitForSelector('#reviewsWrapper .vote-btn');
        assert.equal(await page.locator('#reviewsWrapper h4').first().textContent(), '<b>Test</b>');
        assert.equal(await page.locator('#reviewsWrapper p i, #reviewsWrapper h4 b').count(), 0);
        assert.equal(await page.locator('#reviewsWrapper .vote-btn:disabled').count(), 2);
        const tech = page.locator('#technologies');
        await tech.scrollIntoViewIfNeeded();
        const pythonIcon = tech.locator('img[src$="python.svg"]').first();
        // The loop moves continuously. Enter the band first so hover pauses it.
        await tech.locator('.tech-band').hover();
        await pythonIcon.hover();
        await page.waitForFunction(()=> {
            const track = document.querySelector('.tech-track');
            const logo = track.querySelector('img[src$="python.svg"]');
            return getComputedStyle(track).animationPlayState === 'paused' && getComputedStyle(logo).filter === 'none';
        });
        assert.equal(await tech.getByRole('listitem').count(),9);
        await page.mouse.move(0,0);
        await page.waitForFunction(()=>getComputedStyle(document.querySelector('.tech-track')).animationPlayState==='running');
        if (process.argv.includes('--screenshots')) {
            await page.waitForFunction(()=>document.querySelector('#tech-title span').textContent==='المستخدمة');
            await tech.screenshot({path:path.join(__dirname,'tech-desktop.png')});
        }
        console.log('OK desktop tech hover, original color, motion and accessible list');
        await page.locator('.team-card').first().click();
        await page.waitForSelector('#cvModal.show #cvProjects li');
        await page.click('#cvModal .close-cv');
        reply = {success:false,status:'error',reason:'unavailable'};
        const like = page.locator('.vote-btn.like').first();
        await like.click();
        await page.waitForSelector('.vote-btn.like:enabled');
        assert.match(await page.textContent('#toastMessage'),/غير متاح/);
        assert.equal(await like.locator('.count').textContent(), '2');
        reply = {success:true};
        await like.click();
        await page.waitForSelector('.vote-btn.like:enabled');
        await like.click();
        assert.equal(await like.locator('.count').textContent(), '3');
        assert.equal(sent.length, 2);
        await page.click('#openReviewModal');
        await page.fill('#revName','تجربة');
        await page.fill('#revRole','طالب');
        await page.fill('#revText','تقييم تجريبي');
        reply = {success:false,status:'error',reason:'limited'};
        await page.click('#submitRevBtn');
        await page.waitForSelector('#reviewStatus:not(:empty)');
        assert.match(await page.textContent('#reviewStatus'),/عشر دقائق/);
        assert.equal(await page.inputValue('#revText'), 'تقييم تجريبي');
        reply = {success:true,status:'success'};
        await page.click('#submitRevBtn');
        await page.waitForSelector('#reviewModal.show',{state:'hidden'});
        assert.equal(sent.length,4);
        console.log('OK home, team, hero, review rendering, votes, submission and recovery');
        await open('pages/order.html');
        await page.fill('#couponInput','RTT10');
        await page.click('#applyCoupon');
        assert.match(await page.textContent('#couponMessage'), /لا يوجد عرض/);
        await page.fill('#clientName', 'اختبار محلي');
        await page.fill('#phone', '-------');
        await page.fill('#university', 'جامعة');
        await page.click('[data-next="2"]');
        assert.ok(await page.isVisible('#step1'));
        await page.fill('#phone', '+9647700000000');
        await page.click('[data-next="2"]');
        await page.fill('#researchTitle', 'دراسة');
        await page.selectOption('#serviceType','40000');
        await page.check('#isPractical');
        await page.setInputFiles('#projectFile',{name:'a.pdf',mimeType:'application/pdf',buffer:Buffer.from('wrong format')});
        await page.click('[data-next="3"]');
        await page.fill('#deadline','2040-01-01');
        await page.fill('#notes','=example');
        await page.click('.submit-btn');
        await page.waitForSelector('#step2.active-step');
        assert.equal(sent.length,4);
        await page.setInputFiles('#projectFile',{name:'large.pdf', mimeType:'application/pdf', buffer:Buffer.alloc(10*1024*1024+1)});
        await page.click('[data-next="3"]');
        await page.click('.submit-btn');
        await page.waitForSelector('#step2.active-step');
        assert.equal(sent.length,4);
        await page.setInputFiles('#projectFile',{name:'test.pdf',mimeType:'application/pdf',buffer:Buffer.from('%PDF-1.7\n%%EOF')});
        await page.click('[data-next="3"]');
        reply = {success:false};
        await page.click('.submit-btn');
        await page.waitForSelector('#orderStatus:not(:empty)');
        assert.equal(await page.inputValue('#clientName'), 'اختبار محلي');
        assert.match(sent.at(-1).fileName, /^research-[a-f0-9]{32}\.pdf$/);
        assert.equal(sent.at(-1).fileType,'application/pdf');
        assert.equal(sent.at(-1).notes,"'=example");
        assert.equal(sent.at(-1).expectedPrice.replace(/\D/g,''),'100000');
        reply = {status:'success'};
        await page.click('.submit-btn');
        await page.waitForSelector('#step1.active-step');
        assert.equal(await page.inputValue('#clientName'), '');
        assert.equal(sent.length,6);
        await page.fill('#clientName','تجربة');
        await page.fill('#phone','٠٧٧٠٠٠٠٠٠٠٠');
        await page.fill('#university','جامعة');
        await page.click('[data-next="2"]');
        await page.fill('#researchTitle', 'دراسة');
        await page.selectOption('#serviceType','5000');
        await page.click('[data-next="3"]');
        await page.fill('#deadline','2040-01-01');
        await page.click('.submit-btn');
        await page.waitForSelector('#step1.active-step');
        assert.equal(sent.at(-1).fileContent,'');
        assert.equal(sent.at(-1).expectedPrice.replace(/\D/g,''),'25000');
        console.log('OK academic order, optional attachment, size, types, estimate, recovery and reset');
        for (const name of ['website','app','electronics','game']) {
            await page.setViewportSize({width:name==='website' ? 1280 : 390,height:850});
            await open('pages/' + name + '-order.html');
            await page.fill('#clientName','عميل');
            await page.fill('#phone','٠٧٧٠٠٠٠٠٠٠٠');
            await page.locator('[data-next]').first().click();
            for (const input of await page.locator('.active-step input[required]:not([type=number]), .active-step textarea[required]').all()) {
                await input.fill('تفاصيل تجريبية');
            }
            for (const select of await page.locator('.active-step select[required]').all()) await select.selectOption({index:1});
            await page.locator('[data-next]').last().click();
            await page.click('#prepareWhatsapp');
            const whatsapp = new URL(await page.getAttribute('#whatsappRequest','href'));
            assert.equal(whatsapp.hostname,'wa.me');
            assert.ok(whatsapp.searchParams.get('text').includes('تفاصيل تجريبية'));
            assert.equal(sent.length,7);
            console.log('OK ' + name + ' WhatsApp draft');
        }
        await open('pages/legal.html#privacy');
        await page.waitForSelector('#privacy.active');
        for (const file of fs.readdirSync(path.join(dir,'pages')).filter(s => s.endsWith('.html') && !/order|legal/.test(s))) {
            await open('pages/' + file);
        }
        await open('404.html');
        assert.deepEqual(failure,[]);
        console.log('OK all HTML pages with Vercel CSP, no page errors');
        for (const name of ['order', 'app-order', 'electronics-order', 'website-order', 'game-order']) {
            await page.goto(pathToFileURL(path.join(dir,'pages',name + '.html')).href);
            await page.fill('#clientName','تجربة محلية');
            await page.fill('#phone','07700000000');
            if (name === 'order') await page.fill('#university','جامعة');
            await page.locator('[data-next]').first().click();
            await page.waitForSelector('.form-step:nth-of-type(2).active-step');
        }
        assert.deepEqual(failure,[]);
        console.log('OK file:// preview of all five forms');
    } finally {
        await browser.close();
    }
}
run().catch(err => { console.error(err.message, failure); process.exitCode = 1; });
