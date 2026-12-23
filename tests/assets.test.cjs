
'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const read = file => fs.readFileSync(path.join(root,file),'utf8');

test('Local icon subset covers markup and icons added by scripts', () => {
    const css = read('fonts/icons.css');
    const covered = new Set(Array.from(css.matchAll(/\.(bx[ls]?-[\w-]+):before/g), m=>m[1]));
    for (const dir of ['.', 'pages', 'js']) {
        for (const file of fs.readdirSync(path.join(root,dir)).filter(f=>/\.(html|js)$/.test(f))) {
            const contents = read(path.join(dir,file));
            for (const [icon] of contents.matchAll(/\bbx[ls]?-[\w-]+/g)) {
                assert.ok(covered.has(icon), file + ' uses missing icon ' + icon);
            }
        }
    }
});

test('Local font references resolve to WOFF2 files', () => {
    for (const file of ['fonts/icons.css','fonts/tajawal.css']) {
        const urls = [...read(file).matchAll(/url\(['"]?([^'")]+)['"]?\)/g)];
        assert.ok(urls.length, file);
        for (const [,url] of urls) {
            assert.match(url,/^[\w.-]+\.woff2$/);
            assert.equal(fs.readFileSync(path.join(root,'fonts',url)).toString('ascii',0,4),'wOF2');
        }
    }
});

test('Team portraits stay local, lazy and within the image budget', () => {
    const imgs = read('index.html').match(/<img\b[^>]*src="pics\/team\/[^>]*>/g) || [];
    assert.ok(imgs.length > 0);
    const paths = new Set();
    for (const img of imgs) {
        assert.match(img,/loading="lazy"/);
        paths.add(img.match(/src="(pics\/team\/[\w-]+\.webp)"/)[1]);
    }
    const bytes = [...paths].reduce((sum,file)=>sum+fs.statSync(path.join(root,file)).size,0);
    assert.ok(bytes < 120000, 'Portraits total ' + bytes + ' bytes');
    assert.match(read('robots.txt'),/^Disallow: \/pics\/team\/\s*$/m);
});
