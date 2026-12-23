'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const {calculate} = require('../js/project-pricing.js');
const total = (...args) => Object.values(calculate(...args)).reduce((a,b)=>a+b,0);

test('site includes the first page and one language, and charges for selected features only', () => {
    assert.equal(total('website', {websiteLanguage:'english',websiteType:'portfolio',adminPanel:false},0),150000);
    assert.deepEqual(calculate('website', {websiteType:'store',websiteLanguage:'bilingual',
        payments:true,registration:true,adminPanel:true},3),
        {base:150000,units:75000,websiteType:200000,websiteLanguage:60000,payments:125000,registration:75000,adminPanel:100000});
});

test('platform rates are exclusive and app features add independently', () => {
    for (const [platform,price] of Object.entries({android:300000,ios:350000,both:450000})) {
        assert.equal(total('app',{platform},0),price);
    }
    assert.deepEqual(calculate('app',{backend:'existing',database:true,maps:true,notifications:true},2),
        {base:300000,units:80000,database:100000,maps:80000,notifications:50000});
});

test('hardware supply depends on delivery, and a consultation overrides all extras', () => {
    const settings = {deliverable:'full',controller:'esp32',components:'some',connectivity:'internet',companionApp:true};
    assert.equal(total('electronics',{...settings,delivery:'files'},2),380000);
    assert.equal(total('electronics',{...settings,delivery:'prototype'},2),415000);
    assert.deepEqual(calculate('electronics',{...settings,delivery:'prototype',deliverable:'consultation'},2),{consultation:25000});
});
