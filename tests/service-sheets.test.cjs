const test = require('node:test');
const assert = require('node:assert/strict');
const sheets = require('./service-sheets.cjs');
const answers = {clientName:'=Example',phone:'٠٧٧٠٠٠٠٠٠٠٠',organization:'',projectName:'متجر',
    requirements:'تفاصيل',budget:'',deadline:'2031-02-20',websiteType:'store',pagesCount:'4',
    websiteLanguage:'bilingual',adminPanel:true,registration:true,payments:true,hosting:'opt2',audience:'عائلات',
    contentReady:'',referenceSites:''};
const order = {action:'service_order',service:'website',requestId:'RT-ABCDEF01234567890123',answers};
test('explicit setup keeps research intact and rejects mismatched columns and sharing',()=>{
    const app=sheets();
    assert.equal(app.submit(order).success,false);
    assert.equal(app.tabs.size,1);
    app.setup();app.setup();
    assert.deepEqual([...app.tabs.keys()],['Sheet1','طلبات المواقع','طلبات التطبيقات','طلبات الإلكترونيات','طلبات الألعاب']);
    assert.deepEqual(app.tabs.get('Sheet1'),[['research']]);
    app.options.private=false;
    assert.throws(()=>app.setup());
    assert.equal(app.submit(order).success,false);
    app.options.private=true;
    app.tabs.get('طلبات المواقع')[0][0]='unexpected';
    assert.throws(()=>app.setup());
    assert.equal(app.submit(order).success,false);
    assert.equal(app.tabs.get('طلبات المواقع').length,1);
});
test('one row and one notification on retry, correct estimate, formula and phone are text',()=>{
    const app=sheets();app.setup();
    assert.equal(app.submit(order).requestId,order.requestId);
    assert.equal(app.submit(order).success,true);
    assert.equal(app.submit({...order,answers:{...answers,projectName:'other'}}).success,false);
    const rows=app.tabs.get('طلبات المواقع');
    assert.equal(rows.length,2);
    assert.equal(rows[0].length,rows[1].length);
    assert.equal(rows[1][3],"'=Example");
    assert.equal(rows[1][4],"'٠٧٧٠٠٠٠٠٠٠٠");
    assert.equal(rows[1].at(-2),785000);
    assert.equal(app.mail.length,1);
    assert.doesNotMatch(app.mail[0].join(' '),/٠٧٧|Example/);
});
test('invalid route, estimate override, invalid choices, counts and dates never write',()=>{
    const app=sheets();app.setup();
    for (const service of ['Sheet1','__proto__','constructor','unknown','app']) assert.equal(app.submit({...order,service}).success,false);
    for (const changes of [{websiteType:'toString'},{websiteType:'bad'},{phone:'fake'},{requirements:''},
        {pagesCount:'1.1'},{pagesCount:'0'},{deadline:'2031-02-31'},{adminPanel:'yes'},{expectedPrice:5}])
        assert.equal(app.submit({...order,answers:{...answers,...changes}}).success,false);
    assert.equal(app.mail.length,0);
    for(const rows of app.tabs.values())assert.equal(rows.length,1);
});
test('recover unconfirmed writes with same ID, never retry notifications, handle lock and mail failures',()=>{
    const app=sheets();app.setup();app.options.busy=true;
    assert.equal(app.submit(order).reason,'busy');
    app.options.busy=false;app.options.flushError=true;
    assert.equal(app.submit(order).success,false);
    app.options.flushError=false;
    assert.equal(app.submit(order).success,true);
    assert.equal(app.tabs.get('طلبات المواقع').length,2);
    app.options.mailError=true;
    assert.equal(app.submit({...order,requestId:'RT-AAAAAAAAAAAAAAAAAAAA'}).success,true);
    assert.equal(app.tabs.get('طلبات المواقع').length,3);
});
