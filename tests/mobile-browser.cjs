
'use strict';
const {chromium} = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname,'..');
const headers = Object.fromEntries(require('../vercel.json').headers[0].headers.map(({key,value}) => [key,value]));
const origin = 'https://localhost';
async function run() {
    const browser = await chromium.launch({channel:'chrome',headless:true});
    const screenshots = process.argv.includes('--screenshots');
    const issues = [];
    try {
        const ctx=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:2,serviceWorkers:'block'});
        const page=await ctx.newPage();
        page.setDefaultTimeout(8000);
        const files = new Map();
        const external = new Set();
        page.on('pageerror',e=>issues.push(e.message));
        page.on('console',m=>{if (/violates the following|content security policy|integrity attribute/i.test(m.text())) issues.push(m.text());});
        await ctx.route('**/*',async route=>{
            const req=route.request();
            const url=new URL(req.url());
            if(req.method()!=='GET') {
                issues.push('Unexpected submission');
                return route.abort();
            }
            if(url.origin!==origin) {
                external.add(url.hostname);
                if(url.hostname==='script.google.com') return route.fulfill({headers:{'access-control-allow-origin':'*'},json:[{id:1,name:'عميل',role:'طالب',stars:5,text:'تقييم محلي للتجربة'}]});
                return route.abort();
            }
            const file=path.resolve(root,'.'+decodeURIComponent(url.pathname));
            if (!file.startsWith(root+path.sep) || !fs.existsSync(file)) {
                issues.push('Missing: '+url.pathname);
                return route.fulfill({status:404});
            }
            files.set(url.pathname,fs.statSync(file).size);
            return route.fulfill({path:file,headers});
        });
        const open = async file=>{
            files.clear();external.clear();
            await page.goto(origin+'/'+file);
            await page.waitForLoadState('networkidle');
            const highlighted = await page.evaluate(() => Array.from(document.querySelectorAll(
                'a, button, input, select, textarea, summary, [role="button"], .vision-fold, .vision-fold *'
            )).filter(el => getComputedStyle(el).webkitTapHighlightColor !== 'rgba(0, 0, 0, 0)')
                .map(el => el.tagName + '.' + el.getAttribute('class')));
            assert.deepEqual([...new Set(highlighted)], [], file + ' native tap highlights');
        };
        const rect = sel => page.locator(sel).first().boundingBox();
        const snap = async name => {
            if(screenshots) await page.screenshot({path:path.join(__dirname,name+'.png'), scale:'css'});
        };
        await open('index.html');
        const bytes = [...files.values()].reduce((a,b)=>a+b,0);
        console.log('390 home: unique local bytes',bytes,'requests',files.size,'images',Array.from(files.keys()).filter(f=>f.startsWith('/pics/')), 'external hosts',[...external]);
        console.log('header',await rect('.header'),'logo',await rect('.hero-mark'),'orders',await rect('.soon-box'));
        await snap('home');
        assert.ok(bytes < 450000, 'Initial mobile assets exceeded 450 kB');
        assert.ok(![...files.keys()].some(f=>f.startsWith('/pics/team/')), 'Offscreen portraits loaded at startup');
        assert.ok(![...external].some(host=>/unpkg|fonts\.google/.test(host)));
        assert.equal(await page.locator('.soon-box a').count(),5);
        assert.ok((await rect('.soon-box')).y+(await rect('.soon-box')).height<844);
        assert.ok(await page.evaluate(()=>document.fonts.check('800 24px Tajawal','التطوير') && document.fonts.check('20px boxicons')));
        await page.waitForSelector('.hero-mark:not(.assembling) #photo1',{timeout:15000});
        await snap('assembled');
        const replay = page.locator('.hero-replay');
        const headerLogo = await page.locator('#triangle').getAttribute('src');
        await replay.tap();
        await replay.tap();
        assert.equal(await page.locator('.hero-mark .hero-intro').count(),1);
        await page.waitForFunction(()=>document.querySelectorAll('.hero-intro .details[opacity="1"]').length===3);
        await page.waitForSelector('.hero-mark:not(.assembling) .hero-replay',{timeout:15000});
        assert.equal(await page.locator('#triangle').getAttribute('src'),headerLogo);
        assert.equal(await page.locator('.header .hero-intro').count(),0);
        console.log('OK touch replay, repeated taps, header unchanged');
        await page.tap('.nav-toggle');
        await page.waitForSelector('#mainNav a');
        await page.waitForFunction(()=>!document.querySelector('#mainNav').getAnimations().length);
        await snap('menu');
        await page.tap('#mainNav a[href="#team"]');
        assert.equal(await page.isVisible('#mainNav'),false);
        await page.waitForFunction(()=>{
            const team=document.querySelector('#team').getBoundingClientRect();
            return team.top>0 && team.top<120 && [...document.querySelectorAll('.team-card img')].every(img=>img.naturalWidth);
        });
        await page.locator('.team-card').first().tap();
        await page.waitForSelector('#cvModal.show');
        await page.waitForFunction(()=>document.querySelector('#cvImage').naturalWidth>0);
        await page.tap('#cvModal .close-cv');
        await page.waitForSelector('#cvModal',{state:'hidden'});
        await page.tap('#openReviewModal');
        await page.waitForSelector('#reviewModal.show');
        await page.tap('#closeReviewModal');
        await page.waitForSelector('#reviewModal',{state:'hidden'});
        console.log('OK mobile menu, logo assembly, team portraits and dialogs');
        await page.tap('.nav-toggle');
        await page.tap('#mainNav a[href="#faq"]');
        await page.waitForFunction(()=> {
            const top=document.querySelector('#faq').getBoundingClientRect().top;
            return top >= 66 && top < 100;
        });
        const questions = page.locator('#faq summary');
        assert.equal(await questions.count(),7);
        for (const q of await questions.all()) {
            await q.tap();
            assert.equal(await page.locator('#faq details[open] p:visible').count(),1);
            await q.press('Enter');
            assert.equal(await page.locator('#faq details[open]').count(),0);
        }
        await questions.first().tap();
        const sectionShot = async (id,name)=>{
            await page.locator(id).scrollIntoViewIfNeeded();
            await page.waitForFunction(sel=> {
                const title = document.querySelector(sel+' .cyber-text');
                return title.textContent === title.dataset.targetText && title.decryptInterval;
            },id);
            if(screenshots) await page.locator(id).screenshot({path:path.join(__dirname,name+'.png'),scale:'css',animations:'disabled'});
        };
        await sectionShot('#faq','faq');
        await page.tap('.tech-toggle');
        assert.equal(await page.locator('.tech-list li:visible').count(),9);
        await page.waitForFunction(()=>[...document.querySelectorAll('.tech-list:first-child img')].every(i=>i.naturalWidth));
        await sectionShot('#technologies','technologies');
        await page.locator('.tech-toggle').press('Space');
        await page.waitForSelector('.tech-band.rolling:not(.offscreen)');
        await page.waitForFunction(()=>document.querySelector('.tech-track').getAnimations()[0]?.currentTime>100);
        await page.emulateMedia({reducedMotion:'reduce'});
        await page.waitForSelector('.tech-toggle',{state:'hidden'});
        assert.equal(await page.locator('.tech-list li:visible').count(),9);
        await page.emulateMedia({reducedMotion:'no-preference'});
        await page.waitForSelector('.tech-band.rolling');
        console.log('OK FAQ tap and keyboard, local logos, motion control and reduced motion');
        await open('index.html');
        for(const [name,width,height] of [['small',360,640],['landscape',844,390]]) {
            await page.setViewportSize({width,height});
            await page.waitForFunction(()=>getComputedStyle(document.querySelector('.floating-whatsapp')).visibility==='hidden');
            await snap(name);
        }
        await page.setViewportSize({width:390,height:844});
        await page.waitForSelector('.floating-whatsapp:visible');
        const list=['index.html','404.html',...fs.readdirSync(path.join(root,'pages')).filter(f=>f.endsWith('.html')).map(f=>'pages/'+f)];
        for(const file of list) {
            if(file!=='index.html') await open(file);
            if(file==='pages/app-order.html'||file==='pages/order.html') {
                console.log(file,'header',await rect('.header'),'form',await rect('.container-form'),'field size',await page.locator('#clientName').evaluate(e=>getComputedStyle(e).fontSize));
                await snap(file.split('/')[1].split('.')[0]);
            }
            for(const width of [390,320,360,430,768,844,1024,1025,1366,1440]) {
                await page.setViewportSize({width,height:width===844?390:844});
                const metrics=await page.evaluate(()=>({
                    width:document.documentElement.scrollWidth, header:document.querySelector('.header')?.getBoundingClientRect().bottom,
                    start:document.querySelector('.container-form, .blog-container h1, .article-header, .hero-mark, .legal-container, #portfolio')?.getBoundingClientRect().top
                }));
                if(metrics.width>width+1||metrics.start<metrics.header-1) issues.push([file,width,metrics]);
            }
            await page.setViewportSize({width:390,height:844});
            if(file==='pages/projects.html'){
                await page.tap('[data-filter="apps"]');
                await page.tap('[data-filter="ai"]');
                await page.waitForSelector('.project-card[data-category="ai"]:visible');
                assert.equal(await page.locator('.project-card:not([data-category="ai"]):visible').count(),0);
            }
        }
        console.log(list.length,'pages, layout issues',JSON.stringify(issues));
        assert.deepEqual(issues,[]);
        for(const file of ['order','app-order','website-order','electronics-order','game-order']){
            await open('pages/'+file+'.html');
            await page.fill('#clientName','تجربة الهاتف');
            await page.fill('#phone','07700000000');
            if(file==='order') await page.fill('#university','جامعة');
            await page.locator('[data-next]').first().tap();
            await page.waitForFunction(()=>document.querySelector('.form-step.active-step')?.getAnimations().length===0);
            const h = await rect('.form-step.active-step :is(h2,h3)');
            assert.ok(h.y >= (await rect('.header')).height && h.y<400, file+' step heading '+h.y);
            await page.locator('[data-back]').first().tap();
            assert.equal(await page.inputValue('#clientName'),'تجربة الهاتف');
            assert.ok(await page.isVisible('#clientName'));
        }
        console.log('OK touch navigation and retained input across all five forms');
        assert.deepEqual(issues,[]);
    } finally {await browser.close();}
}
run().catch(e=>{console.error(e);process.exitCode=1;});
