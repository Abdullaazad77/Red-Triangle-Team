'use strict';
const {chromium}=require('playwright');
const fs=require('node:fs');
const path=require('node:path');
const assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..');
const headers=Object.fromEntries(require('../vercel.json').headers[0].headers.map(({key,value})=>[key,value]));
const origin='https://localhost';
const gallery=origin+'/pages/projects.html';
async function run(){
    const browser=await chromium.launch({channel:'chrome',headless:true});
    const errors=[], files=new Map();
    try{
        const ctx=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,serviceWorkers:'block'});
        // Exercise manual link copying without changing the desktop clipboard.
        await ctx.addInitScript(()=>Object.defineProperty(navigator,'clipboard',{value:undefined}));
        const page=await ctx.newPage();
        page.setDefaultTimeout(6500);
        page.on('pageerror',e=>errors.push(e.message));
        page.on('console',m=>{ if (/violates the following|content security policy/i.test(m.text())) errors.push(m.text()); });
        await ctx.route('**/*',r=>{
            const req=r.request();
            const u=new URL(req.url());
            const file=path.resolve(root,'.'+decodeURIComponent(u.pathname));
            if (req.method()!=='GET'||u.origin!==origin||!file.startsWith(root+path.sep)||!fs.existsSync(file)){
                errors.push(u.pathname);
                return r.abort();
            }
            files.set(u.pathname,fs.statSync(file).size);
            return r.fulfill({path:file,headers});
        });
        const shot=async n=>{
            if(process.argv.includes('--screenshots'))await page.screenshot({path:path.join(__dirname,n+'.png'),scale:'css',animations:'disabled'});
        };
        const visible=page.locator('.project-card:visible');
        const modal=page.locator('dialog[open]');
        const width=async (width,height=844)=>{
            await page.setViewportSize({width,height});
            assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
        };
        await page.goto(gallery,{waitUntil:'networkidle'});
        // Chrome may request the site favicon just before or after networkidle.
        const bytes=[...files].reduce((n,[url,size])=>n+(url.endsWith('/red-triangle-icon.png')?0:size),0);
        console.log('Mobile bytes excluding favicon',bytes,'files',files.size);
        assert.ok(bytes<300000);
        assert.equal(await visible.count(),9);
        assert.equal(new Set(await page.locator('.project-card h2').allTextContents()).size,56);
        assert.equal(new Set(await page.locator('.view-details-btn').evaluateAll(links=>links.map(l=>l.hash))).size,56);
        await page.waitForFunction(()=>document.querySelector('.cyber-text').textContent==='الأعمال');
        await shot('gallery-ar');
        await width(1366,920);
        await shot('gallery-wide');
        await width(390);
        await page.tap('[data-project="ids"] .view-details-btn');
        await modal.waitFor();
        await page.waitForFunction(()=>!document.querySelector('dialog').getAnimations().length);
        await shot('gallery-detail');
        assert.equal(new URL(await page.getAttribute('.request-similar','href')).hostname,'wa.me');
        await page.tap('[data-next-project]');
        assert.ok(page.url().endsWith('#work-perfume-store'));
        await page.tap('.dialog-lang');
        await page.waitForSelector('html[lang=en]');
        assert.equal(await page.textContent('#project-title'),'Online perfume store');
        await shot('gallery-detail-en');
        await page.tap('.copy-link');
        assert.equal(await page.inputValue('.manual-link'),gallery+'#work-perfume-store');
        await page.goBack();
        await modal.waitFor({state:'hidden'});
        await page.goForward();
        await modal.waitFor();
        await page.keyboard.press('Escape');
        await modal.waitFor({state:'hidden'});
        await page.tap('.load-projects');
        assert.equal(await visible.count(),18);
        await page.fill('#project-search','xyz-no-such-project');
        assert.equal(await visible.count(),0);
        assert.ok(await page.isVisible('.empty-gallery'));
        await page.tap('.empty-gallery button');
        await page.tap('[data-filter="apps"]');
        await page.fill('#project-search','grand stay');
        assert.equal(await visible.count(),1);
        await page.tap('.language-switch');
        await page.waitForSelector('html[lang=ar]');
        assert.equal(await visible.count(),1);
        await page.fill('#project-search','الفنادق');
        assert.equal(await visible.count(),1);
        await page.tap('.results-line button');
        await page.emulateMedia({reducedMotion:'reduce'});
        await page.tap('.language-switch');
        await page.waitForSelector('html[lang=en]');
        for(const w of [320,375,768,1024,1440])await width(w);
        await width(390);
        await page.tap('[data-filter="apps"]');
        await page.evaluate(()=>scrollTo(0,0));
        await page.waitForFunction(()=>scrollY===0);
        await shot('gallery-apps');
        await page.tap('.results-line button');
        await page.tap('[data-filter="hardware"]');
        await page.tap('.project-card:visible .view-details-btn');
        await page.tap('[data-next-project]');
        assert.match(await page.textContent('.detail-meta'),/Electronics/);
        await page.tap('.close-project');
        await modal.waitFor({state:'hidden'});
        for (const [slug,order] of [['grand-stay','app-order'],['code-clash','game-order'],['perfume-store','website-order'],['radar','electronics-order'],['solar','order']]){
            await page.goto(gallery+'#work-'+slug);
            await page.waitForSelector('html[lang=en] dialog[open]');
            const name=await page.textContent('#project-title');
            await width(320,610);
            assert.ok(await modal.evaluate(el=>el.scrollWidth<=el.clientWidth+2));
            await page.tap('.request-similar');
            await page.waitForSelector('html[lang=en] .container-form');
            assert.equal(new URL(page.url()).pathname,'/pages/'+order+'.html');
            assert.equal(await page.inputValue(order==='order'?'#researchTitle':'#projectName'),name);
            assert.equal(await page.textContent('.order-reference bdi'),name);
            if(slug==='grand-stay') await shot('gallery-order');
            await page.tap('.order-reference button');
            assert.equal(await page.inputValue(order==='order'?'#researchTitle':'#projectName'),'');
            await width(390);
        }
        await page.goto(gallery+'#work-solar');
        await modal.waitFor();
        await page.tap('.close-project');
        await modal.waitFor({state:'hidden'});
        assert.equal(page.url(),gallery);
        assert.deepEqual(errors,[]);
        console.log('OK deep links, filters, dialog language and history, 5 forms, no external submissions');
    }finally{await browser.close();}
}
run().catch(e=>{console.error(e);process.exitCode=1;});
