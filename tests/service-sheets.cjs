// Local Apps Script simulation shared by browser and server tests.
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const crypto = require('node:crypto');
const assert = require('node:assert/strict');

module.exports = function serviceSheets() {
    const options = {private:true};
    const tabs = new Map([['Sheet1',[['research']]]]);
    const mail = [], cache = new Map();
    let locked = false;
    function sheet(rows) {
        return {
            getMaxColumns:()=>26, getLastRow:()=>rows.length,
            getRange(row,col,numRows=1,numCols=1){
                return {
                    setValues(values){rows[row-1]=Array.from(values[0]);return this;},
                    setFontWeight(){return this;},setBackground(){return this;},setFontColor(){return this;},
                    getValues:()=>rows.slice(row-1,row-1+numRows).map(r=>r.slice(col-1,col-1+numCols)),
                    getValue:()=>rows[row-1][col-1],
                    createTextFinder(value){
                        return {
                            matchEntireCell(){return this;},matchCase(){return this;},
                            findNext(){
                                const i=rows.findIndex((r,i)=>i>=row-1 && r[col-1]===value);
                                return i<0?null:{getRow:()=>i+1};
                            }
                        };
                    }
                };
            },
            setRightToLeft(){},setFrozenRows(){},setColumnWidths(){},setColumnWidth(){},hideColumns(){},
            appendRow(row){assert.ok(locked);rows.push(Array.from(row));}
        };
    }
    const book = {
        getSheetByName:name=>tabs.has(name)?sheet(tabs.get(name)):null,
        insertSheet(name){assert.ok(locked);assert.ok(!tabs.has(name));tabs.set(name,[]);return sheet(tabs.get(name));}
    };
    const context={
        console:{info(){},warn(){}},
        PropertiesService:{getScriptProperties:()=>({getProperties:()=>({SPREADSHEET_ID:'orders',SHEET_NAME:'Sheet1',EMAIL_TO:'test@example.org'})})},
        DriveApp:{getFileById:id=>({isTrashed:()=>false,getSharingAccess:()=>options.private && id==='orders'?'PRIVATE':'ANYONE_WITH_LINK'})},
        SpreadsheetApp:{openById:()=>book,flush(){assert.ok(locked);if(options.flushError)throw new Error('flush');}},
        LockService:{getScriptLock:()=>({
            waitLock(){assert.ok(!locked);locked=true;},tryLock(){if(options.busy)return false;this.waitLock();return true;},
            releaseLock(){assert.ok(locked);locked=false;}
        })},
        CacheService:{getScriptCache:()=>({get:k=>cache.get(k),put:(k,v)=>cache.set(k,v)})},
        Utilities:{
            DigestAlgorithm:{SHA_256:'sha256'},Charset:{UTF_8:'utf8'},
            computeDigest:(algorithm,data)=>crypto.createHash(algorithm).update(data).digest(),
            base64EncodeWebSafe:bytes=>bytes.toString('base64url'),
            formatDate:()=> '2030-01-01'
        },
        MailApp:{sendEmail(...args){assert.ok(!locked);if(options.mailError)throw new Error('mail');mail.push(args);}},
        ContentService:{MimeType:{JSON:'json'},createTextOutput:body=>({setMimeType:()=>JSON.parse(body)})}
    };
    vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../server/Orders-Ready.txt'),'utf8'),context);
    return {tabs,mail,options,setup:context.setupServiceOrders,
        submit:payload=>context.doPost({postData:{contents:JSON.stringify(payload)}})};
};
