'use strict';
const {chromium} = require('playwright');
const assert = require('node:assert/strict');
const path = require('node:path');
const sheets = require('./service-sheets.cjs');
const root = path.resolve(__dirname,'..');
const policy = Object.fromEntries(require('../vercel.json').headers[0].headers.map(({key,value})=>[key,value]));
const origin = 'https://localhost';
async function run(){
    const browser=await chromium.launch({channel:'chrome',headless:true});
    try{
        const app=sheets();
        app.setup();
        const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,serviceWorkers:'block'});
        const errors=[],sent=[];
        page.setDefaultTimeout(12000);
        page.on('pageerror',e=>errors.push(e.message));
        page.on('console',m=>{ if(/Content Security Policy|violates the following/i.test(m.text()))errors.push(m.text()); });
        await page.route('**/*',route=>{
            const req=route.request(),url=new URL(req.url());
            if(url.hostname==='script.google.com' && req.method()==='POST'){
                assert.match(url.pathname,/^\/macros\/s\/[^/]+\/exec$/);
                const data=req.postDataJSON();
                sent.push(data);
                const result=app.submit(data);
                // Simulate a lost receipt: a generic success cannot confirm this specific order.
                const json=sent.length===1?{status:'success',success:true}:result;
                return route.fulfill({headers:{'access-control-allow-origin':'*'},json});
            }
            const file=path.resolve(root,'.'+url.pathname);
            if(req.method()!=='GET'||url.origin!==origin||!file.startsWith(root+path.sep)){
                errors.push(url.pathname);return route.abort();
            }
            return route.fulfill({path:file,headers:policy});
        });
        const cases=[
            ['website','طلبات المواقع',150000],
            ['app','طلبات التطبيقات',450000],
            ['electronics','طلبات الإلكترونيات',150000],
            ['game','طلبات الألعاب','بعد المراجعة']
        ];
        for(const [kind,name,price] of cases){
            const before=sent.length;
            await page.goto(origin+'/pages/'+kind+'-order.html');
            if(kind==='app') {
                await page.tap('.language-switch');
                await page.waitForSelector('html[lang=en]');
            }
            if(kind==='electronics') {
                await page.waitForSelector('html[lang=en]');
                await page.tap('.language-switch');
                await page.waitForSelector('html[lang=ar]');
            }
            await page.fill('#clientName','Test');
            await page.fill('#phone','07700000000');
            await page.locator('[data-next]').first().tap();
            for (const input of await page.locator('.active-step input[type=text],.active-step textarea').all()) await input.fill('Project '+kind);
            for (const select of await page.locator('.active-step select').all()) await select.selectOption({index:1});
            if(kind==='game'&&process.argv.includes('--screenshots')){
                await page.evaluate(()=>document.querySelector('#detailsHeading').scrollIntoView({behavior:'instant'}));
                await page.screenshot({path:path.join(__dirname,'game-request.png')});
            }
            await page.locator('[data-next]').last().tap();
            assert.equal(sent.length,before);
            await page.tap('.submit-btn');
            if(kind==='website'){
                await page.waitForFunction(()=>document.querySelector('#requestStatus').textContent.includes('تعذّر'));
                assert.equal(await page.isVisible('#newRequest'),false);
                await page.tap('.submit-btn');
                assert.equal(sent[0].requestId,sent[1].requestId);
            }
            await page.waitForSelector('#newRequest:visible');
            const payload=sent.at(-1);
            assert.equal(payload.service,kind);
            assert.ok((await page.textContent('#requestStatus')).includes(payload.requestId));
            assert.ok(!await page.isVisible('.submit-btn'));
            const rows=app.tabs.get(name);
            assert.equal(rows.length,2);
            assert.equal(rows[1][0],payload.requestId);
            assert.equal(rows[1].at(-2),price);
            assert.equal(rows[1].length,rows[0].length);
            assert.equal(Object.keys(payload.answers).length,await page.locator('form [data-label]').count());
            if(kind==='game'&&process.argv.includes('--screenshots'))await page.screenshot({path:path.join(__dirname,'game-saved.png')});
            console.log('OK',kind,rows[0].length,'columns,',price);
        }
        assert.deepEqual(errors,[]);
        assert.equal(sent.length,5);
        assert.equal(app.mail.length,4);
        assert.deepEqual(app.tabs.get('Sheet1'),[['research']]);
    } finally {await browser.close();}
}
run().catch(error=>{console.error(error);process.exitCode=1;});
