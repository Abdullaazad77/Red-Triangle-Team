// Run after changes to the forms' pricing rules or Apps Script sources.
const fs = require('node:fs');
const path = require('node:path');
const read = name => fs.readFileSync(path.join(__dirname,name),'utf8').trim();
const orders = ['Code.gs','RequestGuard.gs','ServiceOrders.gs','../js/project-rates.js'];
fs.writeFileSync(path.join(__dirname,'Orders-Ready.txt'), orders.map(read).join('\n\n') + '\n');
fs.writeFileSync(path.join(__dirname,'Reviews-Ready.txt'), ['Reviews.gs','RequestGuard.gs'].map(read).join('\n\n') + '\n');
