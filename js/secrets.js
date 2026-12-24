// Keep the artwork, game, audio and panel off the initial page load.
(() => {
    'use strict';
    const base = document.currentScript.src;
    const arrows = '↑↑↓↓←→←→';
    const keys = {ArrowUp:'↑',ArrowDown:'↓',ArrowLeft:'←',ArrowRight:'→'};
    const codes = ['TRIANGLE','FIRE','MATRIX','GOLD','GRAVITY','BLACKHOLE','NEON','RTT','GAME','ERROR',
        arrows+'BA',arrows+'AA',arrows+'BB'];
    const patterns = [...codes,'RESET','SECRETS'];
    let loading, generation = 0;
    function load() {
        if (!loading) {
            const style = document.createElement('link');
            style.rel = 'stylesheet';
            style.href = new URL('../css/secrets.css',base);
            const script = document.createElement('script');
            script.src = new URL('secret-room.js',base);
            loading = Promise.all([style,script].map(el => new Promise((resolve,reject)=>{
                el.onload = resolve;
                el.onerror = reject;
                document.head.append(el);
            }))).catch(err=>{
                style.remove();
                script.remove();
                loading = null;
                throw err;
            });
        }
        return loading;
    }
    async function run(code) {
        const id = ++generation;
        if (code === 'RESET') {
            window.triangleRoom?.stop();
            return;
        }
        try {
            await load();
            if (id === generation) window.triangleRoom.open(code,codes);
        } catch {
            // A failed optional download can be retried with the same gesture.
            if (id === generation) window.triangleRoom?.stop();
        }
    }
    // Keep only a matching prefix. Never inspect characters typed into form controls.
    let prefix = '', last = 0;
    document.addEventListener('focusin',()=>{prefix = '';});
    document.addEventListener('keydown',e=>{
        if (e.defaultPrevented || e.ctrlKey || e.altKey || e.metaKey || e.isComposing ||
            e.target.isContentEditable || e.target.closest?.('input,textarea,select,[role=textbox]')) {
            prefix = '';
            return;
        }
        if (e.repeat) return;
        if (e.key === 'Escape') { prefix = ''; run('RESET'); return; }
        if (e.key === 'Shift') return;
        const key = keys[e.key] || (/^[a-z]$/i.test(e.key) ? e.key.toUpperCase() : '');
        if (!key || e.timeStamp-last > 3500) prefix = '';
        last = e.timeStamp;
        prefix += key;
        while (prefix && !patterns.some(word=>word.startsWith(prefix))) prefix = prefix.slice(1);
        if (patterns.includes(prefix) && !document.querySelector('dialog[open]:not(.rt-room),.cv-modal.show,#secret-overlay')) {
            run(prefix);
            prefix = '';
        }
    });
    window.addEventListener('pagehide',()=>{prefix='';run('RESET');});

    const hero = document.querySelector('.hero-mark');
    const mark = hero || document.querySelector('header .logo, header .brand');
    if (!mark) return;
    let hold, taps = 0, previous = 0, consumed = false;
    const points = new Map();
    function cancel() {
        clearTimeout(hold);
        points.clear();
        taps = 0;
    }
    mark.addEventListener('contextmenu',e=>{if (points.size || consumed) e.preventDefault();});
    mark.addEventListener('dragstart',e=>e.preventDefault());
    mark.addEventListener('pointerdown',e=>{
        if (e.button !== 0) return;
        if (!points.size) consumed = false;
        points.set(e.pointerId,[e.clientX,e.clientY]);
        clearTimeout(hold);
        if (points.size === 2 && hero) {
            consumed = true;
            taps = 0;
            run('GRAVITY');
        } else if (points.size === 1) {
            hold = setTimeout(()=>{
                consumed = true;
                taps = 0;
                run('SECRETS');
            },3000);
        }
    });
    mark.addEventListener('pointermove',e=>{
        const p = points.get(e.pointerId);
        if (p && Math.hypot(e.clientX-p[0],e.clientY-p[1])>16) cancel();
    });
    mark.addEventListener('pointerleave',e=>{if (points.has(e.pointerId)) cancel();});
    mark.addEventListener('pointercancel',cancel);
    document.addEventListener('pointerup',e=>{
        if (!points.has(e.pointerId)) return;
        clearTimeout(hold);
        points.delete(e.pointerId);
        if (consumed || !hero) return;
        taps = e.timeStamp-previous<550 ? taps+1 : 1;
        previous = e.timeStamp;
        if (taps===5) {
            consumed = true;
            taps = 0;
            run(arrows+'BA');
        }
    },true);
    // A touch released after showModal() can click the control now underneath it.
    document.addEventListener('pointerdown',e=>{
        if (e.isPrimary && !mark.contains(e.target)) consumed=false;
    },true);
    document.addEventListener('click',e=>{
        if (consumed && e.detail) {
            e.preventDefault();
            e.stopImmediatePropagation();
            consumed = false;
        }
    },true);
    window.addEventListener('blur',cancel);
    window.addEventListener('pagehide',cancel);

    const vision = document.querySelector('#vision');
    let sides = '', sideTime = 0;
    vision?.addEventListener('click',event=>{
        const item = event.target.closest('[data-side],[data-fold]');
        if (!item) return;
        const value = item.dataset.side || item.dataset.fold;
        if (event.timeStamp-sideTime>2500) sides = '';
        sides = (sides + value[0]).slice(-4);
        sideTime = event.timeStamp;
        if (sides === 'gwag') { sides=''; run('RTT'); }
    });
})();
