'use strict';
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const path=require('node:path');
const root=path.resolve(__dirname,'..');
const headers=Object.fromEntries(require('../vercel.json').headers[0].headers.map(({key,value})=>[key,value]));
const origin='https://localhost';
const cases=[
    ['website', {websiteType:2, websiteLanguage:3}, ['adminPanel','registration','payments'],785000],
    ['app', {platform:3, backend:1}, ['database','notifications','maps'],950000],
    ['electronics', {deliverable:1,controller:2,components:1,delivery:2,connectivity:2}, ['companionApp'],475000]
];
async function run(){
    const browser=await chromium.launch({channel:'chrome',headless:true});
    const errors=[], overlays=[];
    try {
        async function openPage(options) {
            const page=await browser.newPage(options);
            page.setDefaultTimeout(10000);
            page.on('pageerror',e=>errors.push(e.message));
            // Capture transient navigation overlays even if they finish before load.
            await page.exposeFunction('recordOverlay', (path,animation)=>overlays.push([path,animation]));
            await page.addInitScript(()=>{
                document.addEventListener('animationstart',event=>{
                    if(event.target!==document.body || !event.pseudoElement) return;
                    const style=getComputedStyle(document.body,event.pseudoElement);
                    if(style.position==='fixed' && style.inset==='0px') {
                        window.recordOverlay(location.pathname,event.animationName);
                    }
                });
            });
            await page.route('**/*',route=>{
                const req=route.request();
                const url=new URL(req.url());
                if(req.method()!=='GET') errors.push(req.method());
                if(url.origin!==origin || req.method()!=='GET') return route.abort();
                const file=path.resolve(root,'.'+decodeURIComponent(url.pathname));
                if(!file.startsWith(root+path.sep)) return route.abort();
                return route.fulfill({path:file,headers});
            });
            return page;
        }
        const page=await openPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
        const amount=async()=>Number((await page.textContent('#estimateTotal')).replace(/\D/g,''));
        const shot=async name=>{
            if(process.argv.includes('--screenshots')) await page.screenshot({path:path.join(__dirname,name+'.png'),animations:'disabled',scale:'css'});
        };
        for (const [service, selections, extras, expected] of cases) {
            await page.goto(origin+'/pages/'+service+'-order.html');
            if(service==='website') await shot('estimate-start');
            await page.tap('#toggleEstimate');
            assert.deepEqual(overlays,[]);
            assert.equal(await page.inputValue('#clientName'),'');
            for(const [id,index] of Object.entries(selections)) await page.selectOption('#'+id,{index});
            const count=page.locator('.cost-panel input[type=number]');
            for(const bad of ['-1','0.5','1000','']) {
                await count.fill(bad);
                assert.equal(await page.textContent('#estimateTotal'),'—');
            }
            await count.fill('4');
            await count.blur();
            for (const key of extras) await page.check('#'+key);
            assert.equal(await amount(),expected);
            await page.tap('.cost-breakdown summary');
            const sum=await page.locator('.cost-breakdown dd').evaluateAll(nodes=>nodes.reduce((s,n)=>s+Number(n.textContent.replace(/\D/g,'')),0));
            assert.equal(sum,expected);
            const align=async()=>{
                await page.evaluate(()=>{
                    const selector=document.querySelector('#controller') ? '.cost-choice' : '.cost-panel';
                    const target=document.querySelector(selector).getBoundingClientRect();
                    window.scrollBy({top: target.top-(selector==='.cost-panel'?86:280),behavior:'instant'});
                });
                await page.waitForTimeout(220);
            };
            await align();
            await shot('estimate-'+service);
            await page.tap('.language-switch');
            await page.waitForSelector('html[lang=en]');
            await align();
            assert.equal(await page.textContent('#estimateTotal'),'IQD '+expected.toLocaleString('en-US'));
            if(service==='app') await shot('estimate-app-en');
            for(const width of [320,390,1024,1280,390]){
                await page.setViewportSize({width,height:844});
                assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width);
            }
            if(service==='electronics'){
                await page.selectOption('#delivery',{index:1});
                assert.equal(await amount(),400000);
                await page.selectOption('#deliverable',{index:5});
                assert.equal(await amount(),25000);
                await page.selectOption('#deliverable',{index:1});
                await page.selectOption('#delivery',{index:2});
            }
            await page.tap('#finishEstimate');
            await page.fill('#clientName','Test');
            await page.fill('#phone','07700000000');
            await page.locator('[data-next]').first().tap();
            assert.equal(await count.inputValue(),'4');
            assert.equal(await amount(),expected);
            for(const input of await page.locator('.active-step input[type=text][required],.active-step textarea[required]').all()) await input.fill('Details');
            for(const select of await page.locator('.active-step select[required]').all()) if(!await select.inputValue()) await select.selectOption({index:1});
            await page.locator('[data-next]').last().tap();
            await page.tap('#prepareWhatsapp');
            const draft=async()=>new URL(await page.getAttribute('#whatsappRequest','href')).searchParams.get('text');
            assert.ok((await draft()).includes('Estimated cost: IQD '+expected.toLocaleString('en-US')));
            assert.equal((await draft()).match(/: Yes\n/g)?.length,extras.length);
            await page.tap('.language-switch');
            await page.waitForSelector('html[lang=ar]');
            assert.ok((await draft()).includes('التكلفة التقديرية: '+expected.toLocaleString('en-US')+' د.ع'));
            await page.locator('[data-back]').last().tap();
            await count.fill('3');
            assert.equal(await page.getAttribute('#whatsappRequest','href'),null);
            assert.ok(await amount()<expected);
            console.log('OK',service,expected,'IQD');
        }
        const desktop=await openPage({viewport:{width:1366,height:850}});
        await desktop.goto(origin+'/index.html');
        await desktop.waitForSelector('.hero-mark.assembling');
        // Existing visitors can still have the old first-visit flag.
        await desktop.evaluate(()=>localStorage.setItem('rt-logo-intro','seen'));
        await desktop.reload();
        await desktop.waitForSelector('.hero-mark.assembling');
        await desktop.waitForFunction(()=>!document.querySelector('.hero-intro'),null,{timeout:15000});
        const replay = desktop.locator('.hero-replay');
        await replay.click();
        await desktop.waitForSelector('.hero-intro:not(.assembled)');
        await desktop.waitForFunction(()=>document.querySelectorAll('.hero-intro .details[opacity="1"]').length===3);
        await desktop.waitForSelector('.hero-mark:not(.assembling) .hero-replay',{timeout:15000});
        await replay.press('Enter');
        await desktop.waitForSelector('.hero-mark.assembling');
        await desktop.emulateMedia({reducedMotion:'reduce'});
        await desktop.waitForSelector('.hero-replay',{state:'hidden'});
        assert.equal(await desktop.locator('.hero-intro').count(),0);
        await desktop.emulateMedia({reducedMotion:'no-preference'});
        await replay.waitFor({state:'visible'});
        await desktop.evaluate(()=>document.querySelector('#services').scrollIntoView({behavior:'instant'}));
        await desktop.waitForSelector('#services.enter-view');
        for(const card of ['.services-list > div','.project-card']){
            if(card==='.project-card') {
                await desktop.click('#mainNav a[href="pages/projects.html"]');
                await desktop.waitForURL('**/pages/projects.html');
            }
            await desktop.locator(card).first().hover({position:{x:30,y:25}});
            await desktop.waitForSelector('.card-lit');
            if(process.argv.includes('--screenshots') && card!=='.project-card') {
                await desktop.waitForTimeout(480);
                await desktop.screenshot({path:path.join(__dirname,'services-effects.png')});
            }
            await desktop.mouse.move(0,0);
            await desktop.waitForSelector('.card-lit',{state:'detached'});
        }
        await desktop.emulateMedia({reducedMotion:'reduce'});
        await desktop.locator('.project-card').first().hover();
        assert.equal(await desktop.locator('.card-lit').count(),0);
        await desktop.evaluate(()=>window.scrollTo({top:document.body.scrollHeight,behavior:'instant'}));
        await desktop.waitForFunction(()=>document.querySelector('.back-to-top').style.getPropertyValue('--progress')==='100.00%');
        await desktop.click('.back-to-top');
        await desktop.waitForFunction(()=>scrollY===0);
        await desktop.goBack();
        await desktop.waitForSelector('#services');
        assert.deepEqual(overlays,[]);
        assert.equal(await desktop.locator('.hero-mark.assembling').count(),0);
        assert.deepEqual(errors,[]);
        console.log('OK intro, reveal, hover, reduced motion, scroll ring and return');
    } finally {await browser.close();}
}
run().catch(e=>{console.error(e);process.exitCode=1;});
