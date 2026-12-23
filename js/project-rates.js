// Shared with the Google Apps Script order handler. Prices are in IQD.
const projectRates = (() => {
    const rates = {
        website: {
            base: 150000, unit: 25000, per: 'لكل صفحة إضافية', item: 'صفحات إضافية',
            websiteType: {company: 0, store: 200000, learning: 250000, system: 300000, portfolio: 0, other: 0},
            websiteLanguage: {arabic: 0, english: 0, bilingual: 60000, multilingual: 100000},
            adminPanel: 100000, registration: 75000, payments: 125000
        },
        app: {
            base: 300000, unit: 40000, per: 'لكل واجهة إضافية', item: 'واجهات إضافية',
            platform: {android: 0, ios: 50000, both: 150000, advice: 0},
            backend: {server: 150000, existing: 0, none: 0, advice: 0},
            database: 100000, notifications: 50000, maps: 80000
        },
        electronics: {
            base: 90000, unit: 10000, per: 'لكل مستشعر', item: 'ربط المستشعرات',
            deliverable: {full: 60000, software: 0, circuit: 0, repair: 20000, consultation: 25000},
            controller: {arduino: 0, esp32: 20000, esp8266: 15000, stm32: 35000, none: 0, other: 0, advice: 0},
            components: {all: 75000, some: 35000, none: 0},
            connectivity: {offline: 0, internet: 40000, bluetooth: 25000, gsm: 50000, other: 0, advice: 0},
            companionApp: 150000
        }
    };

    function calculate(service, choices, units) {
        const rate = rates[service];
        if (choices.deliverable === 'consultation') return {consultation: rate.deliverable.consultation};
        const items = {base: rate.base};
        if (units) items.units = units * rate.unit;
        for (const [name, choice] of Object.entries(choices)) {
            if (name === 'components' && choices.delivery !== 'prototype') continue;
            const amount = choice === true ? rate[name] : rate[name]?.[choice];
            if (amount) items[name] = amount;
        }
        return items;
    }
    return {rates, calculate};
})();
if (typeof module !== 'undefined') module.exports = projectRates;
