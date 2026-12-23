'use strict';
const {chromium} = require('playwright');
const assert = require('node:assert/strict');
const path = require('node:path');
const root = path.resolve(__dirname,'..');
const headers = Object.fromEntries(require('../vercel.json').headers[0].headers.map(({key,value})=>[key,value]));
const origin = 'https://localhost';

async function test() {
    const browser = await chromium.launch({channel:'chrome',headless:true});
    const errors = [];
    try {
        for (const mobile of [false,true]) {
            const width = mobile ? 390 : 1440;
            const page = await browser.newPage({hasTouch:mobile,isMobile:mobile,viewport:{width,height:mobile?844:960}});
            page.setDefaultTimeout(9500);
            page.on('pageerror',e=>errors.push(e.message));
            page.on('console',m=>{ if(/violates the following|content security policy/i.test(m.text())) errors.push(m.text()); });
            await page.route('**/*',route=>{
                const req=route.request();
                const url=new URL(req.url());
                if(req.method()!=='GET') errors.push(req.method());
                if(url.hostname==='script.google.com') return route.fulfill({json:[],headers:{'access-control-allow-origin':'*'}});
                const file=path.resolve(root,'.'+url.pathname);
                if(url.origin!==origin || !file.startsWith(root+path.sep)) return route.abort();
                return route.fulfill({path:file,headers});
            });
            await page.goto(origin+'/index.html#vision');
            const section=page.locator('#vision');
            const logo=section.locator('.vision-logo');
            const check=async key=>{
                assert.equal(await section.locator('.lit[data-fold]').getAttribute('data-fold'),key);
                assert.equal(await section.locator('[aria-pressed=true]').getAttribute('data-side'),key);
                assert.equal(await section.locator('article:visible').getAttribute('id'),'vision-'+key);
                assert.equal(await section.locator('article:visible > a').count(),2);
            };
            const shot=async name=>{
                if(!process.argv.includes('--screenshots')) return;
                await page.waitForTimeout(530);
                await section.screenshot({path:path.join(__dirname,'vision-'+name+'.png'),scale:'css'});
            };
            await page.waitForSelector('#vision[data-active]');
            await page.evaluate(()=>document.fonts.ready);
            await page.waitForFunction(()=>document.querySelector('#vision').classList.contains('enter-view') || Math.abs(document.querySelector('#vision').getBoundingClientRect().top)<120);
            await page.waitForFunction(()=>document.querySelector('#vision').getAnimations().length===0);
            await section.evaluate(el=>window.scrollTo({top:window.scrollY + el.getBoundingClientRect().top - 104,behavior:'instant'}));
            await check('apps');
            await shot(mobile?'mobile':'desktop');
            const points={web:[405,276],games:[210,400],apps:[178,177]};
            const symbols={web:[404,388],games:[86,377],apps:[245,95]};
            for(const [key,[x,y]] of [...Object.entries(points),...Object.entries(symbols)]) {
                await logo.evaluate(el=>window.scrollBy({top:el.getBoundingClientRect().top-240,behavior:'instant'}));
                await page.waitForFunction(()=>document.querySelector('#vision').getAnimations().length===0);
                const rect=await logo.boundingBox();
                const point=[rect.x+rect.width*x/512,rect.y+rect.height*(y+10)/512];
                if(mobile) await page.touchscreen.tap(...point);
                else await page.mouse.click(...point);
                await check(key);
            }
            await page.locator('[data-side=games]').press('Enter');
            await check('games');
            await shot(mobile?'games-mobile':'games');
            await page.click('.language-switch');
            await page.waitForSelector('html[lang=en]');
            await check('games');
            assert.doesNotMatch(await section.textContent(),/[\u0621-\u064a]/);
            await page.locator('[data-side=web]').press('Space');
            await check('web');
            await shot(mobile?'mobile-en':'desktop-en');
            await page.emulateMedia({reducedMotion:'reduce'});
            for (const size of mobile?[320,360,430,768]:[761,900,1024,1280]) {
                await page.setViewportSize({width:size,height:844});
                for(const key of Object.keys(points)) {
                    await page.click('[data-side='+key+']');
                    await check(key);
                    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
                    assert.equal(await section.evaluate(e=>e.getAnimations({subtree:true}).length),0);
                }
            }
            if(!mobile) {
                const links=await section.locator('article > a').evaluateAll(nodes=>nodes.map(n=>n.href));
                assert.equal(new Set(links).size,6);
                for(const href of links){
                    await page.goto(href);
                    await page.waitForSelector('.project-dialog[open]');
                    const slug=new URL(href).hash.slice(6);
                    assert.equal(await page.textContent('.project-dialog h2'),await page.textContent('[data-project="'+slug+'"] h2'));
                }
            }
            await page.close();
            console.log('OK',mobile?'touch':'desktop', 'logo sides, accessible controls, language, links and reduced motion');
        }
        assert.deepEqual(errors,[]);
    } finally { await browser.close(); }
}
test().catch(e=>{console.error(e);process.exitCode=1;});
