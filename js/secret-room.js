// Loaded by secrets.js only after a deliberate gesture or a matching shortcut.
(() => {
    'use strict';
    const asset = new URL('../pics/red-triangle.svg',document.currentScript.src).href;
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    const t = (ar,en) => document.documentElement.lang==='en' ? en : ar;
    const labels = [
        ['تشكّل الشعار','Logo constellation'],['شرارات الشعلة','Embers'],['مطر الرموز','Code rain'],
        ['الوضع الذهبي','Gold theme'],['جاذبية المؤشر','Gravity'],['الثقب الأسود','Black hole'],
        ['وهج النيون','Neon edges'],['رسالة الفريق','Team message'],['ذاكرة المثلث','Triangle memory'],
        ['خطأ وهمي','Simulated error'],['ألعاب الأركيد','Arcade mode'],['الوضع الخارق','God mode'],['وضع الزعيم','Boss mode']
    ];
    let codes, active, controller, timer, frame, ctx, room, bar, scene, best, muted;
    const storageKey = 'rt-secrets-v1';
    const found = new Set();
    function restore() {
        try {
            const data = JSON.parse(localStorage.getItem(storageKey) || '{}');
            if (Array.isArray(data.found)) for (const code of data.found) if (codes.includes(code)) found.add(code);
            muted = data.muted === true;
            best = Math.max(best || 0, Number.isInteger(data.best) && data.best<=5 ? data.best : 0);
        } catch { best ||= 0; }
    }
    function save() {
        try { localStorage.setItem(storageKey,JSON.stringify({found:[...found],best,muted})); } catch { /* session only */ }
    }
    function awards() {
        return [
            [found.size>0,t('مستكشف المثلث','Triangle explorer'),t('اكتشف سرًا واحدًا','Discover one secret')],
            [found.has(codes[10]),t('عاشق الألعاب','Arcade fan'),t('شغّل وضع الأركيد','Launch arcade mode')],
            [found.has(codes[12]),t('الزعيم','The boss'),t('افتح وضع الزعيم','Unlock boss mode')],
            [found.has('TRIANGLE'),t('مصدر الطاقة','Energy source'),t('شكّل شعار المثلث','Form the triangle logo')],
            [found.size===codes.length,t('العضو السري','Secret member'),t('اكتشف كل الأسرار','Discover every secret')]
        ];
    }
    const iconPaths = {
        close:'M6 6l12 12M18 6L6 18',
        audio:'M3 9h4l5-4v14l-5-4H3zM16 8q4 4 0 8M19 5q7 7 0 14',
        mute:'M3 9h4l5-4v14l-5-4H3zM16 9l6 6M22 9l-6 6',
        lock:'M5 10h14v11H5zM8 10V7a4 4 0 018 0v3M12 14v3',
        tick:'M4 12l5 5L20 6',
        medal:'M7 3H3l6 9m8-9h4l-6 9M8 3l4 7 4-7M18 16a6 6 0 11-12 0 6 6 0 0112 0M10 16l1.5 1.5L14 15',
        star:'M12 2l2.7 6.4 7 .7-5.4 4.8 1.6 7-5.9-3.7L6 21l1.7-7L2 9l7-.6z',
        game:'M6 6h12q3 0 4 11-1 5-6-1H8q-5 6-6 1Q3 6 6 6M6 11h4M8 9v4M15 12h.2M18 10h.2',
        crown:'M3 6l5 5 4-7 4 7 5-5-2 11H5zM6 20h12',
        spark:'M14 2L4 14h7l-1 8 10-12h-7z'
    };
    const icon = key=>'<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+iconPaths[key]+'"/></svg>';
    const button = (name,label)=>'<button type="button" class="rt-icon" data-action="'+name+'" aria-label="'+label+'" title="'+label+'">'+icon(name)+'</button>';
    function soundButton() {
        const el = (room || bar).querySelector('[data-action=sound]');
        const name = muted ? t('تشغيل الصوت','Enable sound') : t('كتم الصوت','Mute sound');
        el.innerHTML = icon(muted?'mute':'audio');
        el.title = name;
        el.setAttribute('aria-label',name);
        el.onclick = ()=>{
            muted = !muted;
            save();
            if (muted) silence();
            else tone([440,660]);
            soundButton();
        };
    }
    function silence() {
        if (ctx) ctx.close().catch(()=>{});
        ctx = null;
    }
    function tone(notes) {
        if (muted || document.hidden) return;
        try {
            ctx ||= new (window.AudioContext || window.webkitAudioContext)();
            if (ctx.state==='suspended') ctx.resume().catch(()=>{});
            const now=ctx.currentTime;
            notes.forEach((note,i)=>{
                const [freq,type,delay,duration]=Array.isArray(note)?note:[note,'sine',i*.11,.22];
                const osc=ctx.createOscillator(), gain=ctx.createGain(), start=now+delay;
                osc.type = type;
                osc.frequency.value = freq;
                gain.gain.setValueAtTime(.001,start);
                gain.gain.exponentialRampToValueAtTime(.045,start+.015);
                gain.gain.exponentialRampToValueAtTime(.001,start+duration);
                osc.connect(gain);
                gain.connect(ctx.destination);
                osc.start(start);
                osc.stop(start+duration+.01);
            });
        } catch { /* Visual feedback remains available. */ }
    }
    function stop() {
        clearTimeout(timer);
        cancelAnimationFrame(frame);
        controller?.abort();
        silence();
        room?.close();
        for (const el of [room,bar,scene]) el?.remove();
        document.documentElement.removeAttribute('data-rt-effect');
        room = bar = scene = active = null;
    }
    function listen(target,event,fn) {
        target.addEventListener(event,fn,{signal:controller.signal});
    }
    function open(code,list=codes) {
        stop();
        codes = list;
        restore();
        controller = new AbortController();
        active = code;
        const index = codes.indexOf(code);
        const old = awards().map(row=>row[0]);
        if (index>=0) { found.add(code); save(); }
        const unlocked = awards().filter(([won],i)=>won && !old[i]).map(row=>row[1]);
        listen(document,'site-language',()=>open(active));
        listen(document,'visibilitychange',()=>{ if (document.hidden && active!=='SECRETS') stop(); });
        listen(motion,'change',()=>{if(active!=='SECRETS') stop();});
        if (code==='SECRETS' || code==='GAME') {
            room=document.createElement('dialog');
            room.className='rt-room';
            room.setAttribute('aria-labelledby','rt-title');
            const title=code==='GAME'?t(...labels[8]):t('أسرار المثلث','Triangle secrets');
            room.innerHTML='<div class="rt-head"><img width="46" height="46" src="'+asset+'" alt=""><div><small>RED TRIANGLE</small><h2 id="rt-title">'+title+'</h2></div>'+
                button('sound','')+button('close',t('إغلاق','Close'))+'</div><div class="rt-body"></div>';
            document.body.append(room);
            room.querySelector('[data-action=close]').onclick=stop;
            room.addEventListener('cancel',e=>{e.preventDefault();stop();});
            room.addEventListener('click',e=>{
                if (e.target!==e.currentTarget) return;
                const r=e.currentTarget.getBoundingClientRect();
                if (e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom) stop();
            });
            soundButton();
            const body=room.querySelector('.rt-body');
            if (code==='GAME') game(body,unlocked);
            else menu(body);
            room.showModal();
            return;
        }
        if(index<0) {stop();return;}
        const notes=[[330,494,660],[220,440,880],[520,390,260],[523,659,784],[294,440],[392,247,147],[440,554,880],[392,523,659,784]];
        if (index<8) tone(notes[index]);
        launchEffect(code,index,unlocked);
    }

    function discoveries(pane) {
        const caption=t('جرّب رمزًا أو تسلسلًا من الأزرار','Try a code or a sequence of keys');
        pane.innerHTML='<label for="rt-guess">'+caption+'</label>'+
            '<div class="rt-input"><input id="rt-guess" dir="ltr" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="24">'+
            '<button type="button">'+t('تجربة','Try')+'</button></div>'+
            '<div class="rt-keys" dir="ltr">'+[...'↑↓←→AB⌫'].map(key=>'<button type="button">'+key+'</button>').join('')+'</div>'+
            '<p role="status">'+t('تظهر هنا الرموز التي تكتشفها.','Your discovered codes appear here.')+'</p>'+
            '<div class="rt-grid">'+codes.map((c,i)=>found.has(c)?
                '<button type="button" data-code="'+c+'" class="won'+(c.startsWith('↑')?' sequence':'')+'"><bdi dir="ltr">'+c+'</bdi><span>'+t(...labels[i])+'</span>'+icon('tick')+'</button>':'').join('')+'</div>';
        const field=pane.querySelector('input'), hint=pane.querySelector('[role=status]');
        const attempt=()=>{
            const code=field.value.toUpperCase().replace(/\s/g,'');
            if (codes.includes(code)) return open(code);
            if (code==='RESET') return stop();
            hint.textContent=t('لم يفتح هذا التسلسل سرًا. جرّب مجددًا.','No match. Try another sequence.');
            field.select();
        };
        pane.querySelector('.rt-input button').onclick=attempt;
        field.onkeydown=e=>{
            if(e.key==='Enter' && !e.isComposing) { e.preventDefault(); attempt(); }
        };
        for(const key of pane.querySelectorAll('.rt-keys button')) key.onclick=()=>{
            if (key.textContent==='⌫') field.value=field.value.slice(0,-1);
            else if (field.value.length<field.maxLength) field.value+=key.textContent;
        };
        for(const b of pane.querySelectorAll('[data-code]')) b.onclick=()=>open(b.dataset.code);
    }

    function menu(body) {
        const badges = awards();
        const count = badges.filter(row=>row[0]).length;
        const tabs = [t('الأسرار','Secrets'),t('الإنجازات','Badges'),t('الإيماءات','Gestures')];
        body.innerHTML='<div class="rt-count"><span>'+t('الأسرار المكتشفة','Secrets found')+'</span><b dir="ltr">'+found.size+' / '+codes.length+'</b></div>'+
            '<div class="rt-meter">'+codes.map(k=>'<i class="'+(found.has(k)?'won':'')+'"></i>').join('')+'</div>'+
            '<div class="rt-tabs">'+tabs.map((tab,i)=>'<button type="button">'+tab+(i===1?' · '+count:'')+'</button>').join('')+'</div><div class="rt-pane"></div>';
        const pane=body.querySelector('.rt-pane');
        const buttons=[...body.querySelectorAll('.rt-tabs button')];
        function tab(n) {
            buttons.forEach((b,i)=>b.setAttribute('aria-pressed',String(n===i)));
            if (n===0) {
                discoveries(pane);
            } else if(n===1) {
                pane.innerHTML='<p>'+t('يفتح كل إنجاز عند إكمال شرطه على هذا الجهاز.','Complete each challenge to collect its badge on this device.')+'</p>'+
                    badges.map(([won,name,detail],i)=>'<div class="rt-award '+(won?'won':'')+'"><div>'+icon(['star','game','crown','spark','medal'][i])+'</div><div><strong>'+name+'</strong><small>'+detail+'</small></div><span aria-label="'+(won?t('مكتمل','Earned'):t('مغلق','Locked'))+'">'+icon(won?'tick':'lock')+'</span></div>').join('')+
                    '<p>'+t('أفضل نتيجة في ذاكرة المثلث','Triangle memory best')+' · <bdi dir="ltr">'+best+' / 5</bdi></p>';
            } else {
                pane.innerHTML='<p>'+t('ارسم مثلثًا مغلقًا بإصبعك أو بالمؤشر لتجميع الشعار.','Draw a closed triangle with a finger or pointer to form the logo.')+'</p>'+
                    '<svg class="rt-pad" viewBox="0 0 320 164" aria-hidden="true"><path d="M160 20L74 144H246Z"/><polyline points=""/></svg>'+
                    '<div role="status" class="rt-hint"></div><ul>'+
                    [t('جرّب تغيير عدد النقرات أو الأصابع على الشعار الرئيسي.','Vary the number of taps or fingers on the main logo.'),
                     t('هل للأضلاع الثلاثة ترتيب خفي؟','Can you find a hidden order in the three sides?')]
                     .map(hint=>'<li>'+hint+'</li>').join('')+'</ul>';
                drawing(pane);
            }
            room.scrollTop=0;
        }
        buttons.forEach((b,i)=>b.onclick=()=>tab(i));
        tab(0);
    }

    // Fit a closed trace to three straight sides, regardless of start corner or winding.
    function triangle(points) {
        const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
        const cross=(a,b,p)=>(b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-a[0]);
        const farthest=score=>points.reduce((a,b)=>score(a)>score(b)?a:b);
        if(points.length<4 || dist(points[0],points.at(-1))>34) return false;
        const a=farthest(p=>dist(points[0],p)), b=farthest(p=>dist(a,p));
        const c=farthest(p=>Math.abs(cross(a,b,p)));
        const area=Math.abs(cross(a,b,c)), perimeter=dist(a,b)+dist(b,c)+dist(c,a);
        const length=points.slice(1).reduce((l,p,i)=>l+dist(p,points[i]),0);
        if(area<3600 || length<.8*perimeter || length>1.32*perimeter) return false;
        const edges=[[a,b],[b,c],[c,a]];
        return points.every(p=>edges.some(([v,w])=>Math.abs(cross(v,w,p))<dist(v,w)*14));
    }
    function drawing(pane) {
        const pad=pane.querySelector('svg'), trace=pad.querySelector('polyline');
        let points=[], id;
        const add=e=>{
            const p=new DOMPoint(e.clientX,e.clientY).matrixTransform(pad.getScreenCTM().inverse());
            if(points.length<512) points.push([Math.round(p.x),Math.round(p.y)]);
            trace.setAttribute('points',points.join(' '));
        };
        pad.onpointerdown=e=>{
            if(!e.isPrimary) return;
            points=[];
            id=e.pointerId;
            pad.setPointerCapture(id);
            add(e);
        };
        pad.onpointermove=e=>{if(id===e.pointerId)add(e);};
        pad.onpointercancel=()=>{id=undefined;};
        pad.onpointerup=e=>{
            if (id!==e.pointerId) return;
            id=undefined;
            add(e);
            if (triangle(points)) open('TRIANGLE');
            else pane.querySelector('.rt-hint').textContent=t('جرّب مجددًا وأغلق الأضلاع الثلاثة.','Try closing all three sides.');
        };
    }

    function game(body,unlocked) {
        const names=[t('تطبيقات','Apps'),t('مواقع','Web'),t('ألعاب','Games')];
        const notes=[330,440,554];
        body.innerHTML='<div class="rt-game">'+(unlocked.length?'<small>'+unlocked.join(' · ')+'</small>':'')+
            '<div class="rt-count"><b></b><span></span></div><p role="status"></p>'+
            '<div class="rt-board">'+names.map((name,i)=>'<button type="button"><b>'+(i+1)+'</b>'+name+'</button>').join('')+
            '<img src="'+asset+'" alt=""></div><button type="button" class="rt-start">'+t('ابدأ اللعب','Start game')+'</button>'+
            '<button type="button" class="rt-secondary">'+t('العودة للأسرار','Back to secrets')+'</button></div>';
        const pads=[...body.querySelectorAll('.rt-board button')], start=body.querySelector('.rt-start');
        const status=body.querySelector('p'), seq=[];
        let listening=false, step=0;
        function score() {
            body.querySelector('.rt-count b').textContent=t('الجولة ','Round ')+'\u2066'+(seq.length||1)+' / 5\u2069';
            body.querySelector('.rt-count span').textContent=t('أفضل نتيجة ','Best ')+best;
        }
        function light(n) {
            pads.forEach((pad,i)=>pad.classList.toggle('lit',i===n));
            if(n>=0) tone([notes[n]]);
        }
        function round() {
            listening=false;
            step=0;
            seq.push(Math.floor(Math.random()*3));
            start.hidden=true;
            score();
            let cursor=0;
            function next() {
                if (cursor===seq.length) {
                    status.textContent=t('دورك الآن. كرّر الترتيب.','Your turn. Repeat the pattern.');
                    listening=true;
                    return;
                }
                const n=seq[cursor++];
                status.textContent=t('تذكّر ','Remember ')+names[n]+' · '+(n+1);
                light(n);
                timer=setTimeout(()=>{light(-1);timer=setTimeout(next,240);},660);
            }
            next();
        }
        function finish(won) {
            listening=false;
            status.textContent=won?t('أحسنت! أكملت الجولات الخمس.','You mastered all five rounds!'):
                t('انقطع التسلسل. جرّب مرة أخرى.','Pattern missed. Try again.');
            start.textContent=t('العب مجددًا','Play again');
            start.hidden=false;
        }
        function press(i) {
            if(!listening) return;
            clearTimeout(timer);
            light(i);
            timer=setTimeout(()=>light(-1),240);
            if (seq[step++]!==i) return finish(false);
            if (step!==seq.length) return;
            listening=false;
            best=Math.max(best,seq.length);
            save();
            score();
            if (seq.length===5) return finish(true);
            status.textContent=t('صحيح! استعد للجولة التالية.','Correct! Get ready.');
            clearTimeout(timer);
            timer=setTimeout(()=>{light(-1);timer=setTimeout(round,500);},400);
        }
        score();
        status.textContent=t('احفظ ترتيب الأضلاع ثم انقرها أو اضغط الأرقام 1 و2 و3.','Watch the sides, then tap or press 1, 2 and 3 in order.');
        start.onclick=()=>{seq.length=0;clearTimeout(timer);pads[0].focus({preventScroll:true});round();};
        pads.forEach((pad,i)=>pad.onclick=()=>press(i));
        listen(room,'keydown',e=>{if(!e.repeat && /^[123]$/.test(e.key))press(Number(e.key)-1);});
        body.querySelector('.rt-secondary').onclick=()=>open('SECRETS');
    }

    // Pitch, waveform, offset and duration from the original four sound cues.
    const retro = [
        ['ERROR 404','FATAL SYSTEM FAILURE','⚠️','#fff','#ff0000',
            [[100,'sawtooth',0,.15],[50,'square',.1,.3],[900,'sawtooth',.15,.05],[30,'square',.2,.5],[400,'sawtooth',.4,.1]]],
        ['1-UP!','ARCADE MODE','👾','#00ffcc','#ff00ff',
            [[440,'square',0,.1],[880,'square',.1,.3]]],
        ['2-UP!','GOD MODE','🚀','#39ff14','#ff6600',
            [[300,'sawtooth',0,.1],[500,'sawtooth',.1,.1],[700,'sawtooth',.2,.1],[900,'sawtooth',.3,.4]]],
        ['3-UP!','BOSS MODE UNLOCKED','🤖','#ff0000','#d4af37',
            [[150,'square',0,.2],[200,'square',.2,.2],[100,'sawtooth',.4,.3],[1200,'square',.7,.6]]]
    ];
    // A tiny local pixel alphabet keeps the arcade titles sharp even offline.
    function pixelTitle(text) {
        const glyphs={
            '1':[4,12,4,4,4,4,14], '2':[14,17,1,6,8,16,31], '3':[30,1,1,14,1,1,30],
            '4':[2,6,10,18,31,2,2], '0':[14,17,19,21,25,17,14], '-':[0,0,0,31,0,0,0],
            U:[17,17,17,17,17,17,14], P:[30,17,17,30,16,16,16], '!':[4,4,4,4,4,0,4],
            E:[31,16,16,30,16,16,31], R:[30,17,17,30,20,18,17], O:[14,17,17,17,17,17,14]
        };
        let path='';
        [...text].forEach((char,i)=>glyphs[char]?.forEach((row,y)=>{
            for(let x=0;x<5;x++) if(row & (16>>x)) path+='M'+(i*6+x)+' '+y+'h1.04v1.04h-1.04Z';
        }));
        return '<svg class="rt-pixel" viewBox="0 0 '+(text.length*6-1)+' 7" fill="currentColor"><title>'+text+'</title><path d="'+path+'"/></svg>';
    }
    function arcade(index) {
        const [headline,caption,sprite,ink,shadow,track]=retro[index];
        const error=index===0;
        tone(track);
        scene.classList.add('rt-arcade');
        if(error) scene.classList.add('rt-fault');
        scene.style.setProperty('--ink',ink);
        scene.style.setProperty('--shadow',shadow);
        scene.dir='ltr';
        scene.innerHTML='<div class="rt-fly"><div>'+sprite+'</div></div>'+
            '<div class="rt-display">'+pixelTitle(headline)+'<strong>'+caption+'</strong>'+
            '<small>'+(error?'SYSTEM BREACH DETECTED...':'RED TRIANGLE SYSTEM OVERRIDE')+'</small></div>';
        const duration=error?5000:4500;
        timer=setTimeout(()=>{
            if(motion.matches) return stop();
            scene.classList.add('rt-leaving');
            bar.classList.add('rt-leaving');
            timer=setTimeout(stop,800);
        },duration);
    }

    function launchEffect(code,index,unlocked) {
        const root=document.documentElement;
        root.dataset.rtEffect=code;
        bar=document.createElement('div');
        bar.className='rt-bar';
        const title=t(...labels[index]);
        bar.innerHTML='<div class="rt-status">'+icon('medal')+
            '<span role="status">'+title+(unlocked.length?'<small>'+t('إنجاز جديد · ','Unlocked · ')+unlocked.join(' · ')+'</small>':'')+'</span></div>'+
            button('sound','')+button('close',t('إيقاف التأثير','Stop effect'));
        document.body.append(bar);
        bar.querySelector('[data-action=close]').onclick=stop;
        soundButton();
        scene=document.createElement('div');
        scene.className='rt-scene';
        scene.setAttribute('aria-hidden','true');
        document.body.append(scene);
        if (index>=9) return arcade(index-9);
        if (code==='RTT') {
            const caption=t('فريق المثلث الأحمر','Red Triangle Team');
            const headline=t('ثلاثة أضلاع، طاقة واحدة، وإبداع بلا حدود.','Three sides, one energy, limitless creativity.');
            scene.classList.add('rt-stage');
            scene.innerHTML='<div class="rt-poster"><img width="108" height="108" src="'+asset+'" alt="">'+
                '<small>'+caption+'</small><strong>'+headline+'</strong></div>';
            bar.querySelector('[role=status]').setAttribute('aria-label',title+' · '+headline+' '+unlocked.join(' '));
        } else if (code!=='GOLD' && code!=='NEON') {
            particles(code);
        }
        timer=setTimeout(stop,code==='GOLD'||code==='NEON'?15000:code==='GRAVITY'?12000:6500);
    }

    // One canvas at most. Cap backing pixels and frame rate even on high-DPI screens.
    function particles(code) {
        const canvas=document.createElement('canvas');
        scene.append(canvas);
        const g=canvas.getContext('2d');
        if (!g) return;
        let w,h,cx,cy,r,x,y,scale;
        function resize() {
            w=innerWidth;h=innerHeight;
            scale=Math.min(devicePixelRatio,1.5,Math.sqrt(1500000/(w*h)));
            canvas.width=Math.round(w*scale);
            canvas.height=Math.round(h*scale);
            g.setTransform(scale,0,0,scale,0,0);
            cx=x=w/2;cy=y=h*.47;r=Math.min(w*.33,h*.28,214);
        }
        resize();
        const small=w<760;
        const mark=document.querySelector('.hero-mark');
        if (code==='TRIANGLE'||code==='BLACKHOLE') scene.classList.add('rt-stage');
        const image=new Image();
        if (code==='TRIANGLE'||code==='FIRE') image.src=asset;
        const points=Array.from({length:small?90:180},()=>({
            u:Math.random(),v:Math.random(),a:Math.random()*Math.PI*2,
            x:Math.random()*w,y:Math.random()*h,vx:0,vy:0
        }));
        // Sample the actual logo silhouette, including the phone and controller cutouts.
        function sample() {
            const stamp=document.createElement('canvas');
            stamp.width=stamp.height=64;
            const pen=stamp.getContext('2d');
            if(!pen) return;
            pen.drawImage(image,0,0,64,64);
            try {
                const pixels=pen.getImageData(0,0,64,64).data,targets=[];
                for(let i=0;i<4096;i++) if(pixels[i*4+3]>120) targets.push(i);
                if(targets.length) points.forEach((p,i)=>{
                    const n=targets[Math.floor(i*targets.length/points.length)];
                    p.tx=(n%64-32)/32;p.ty=(Math.floor(n/64)-32)/32;
                });
            } catch { /* file:// browsers can restrict canvas reads */ }
        }
        if (code==='TRIANGLE') {
            image.onload=()=>{if(!controller.signal.aborted && canvas.isConnected){sample();if(motion.matches)paint(3);}};
        }
        function move(e) { x=e.clientX;y=e.clientY; }
        if(code==='GRAVITY') {
            listen(window,'pointermove',move);
            listen(window,'pointerdown',move);
        }
        function dot(px,py,size,color) {
            g.fillStyle=color;
            g.beginPath();g.arc(px,py,size,0,Math.PI*2);g.fill();
        }
        function paint(t) {
            g.clearRect(0,0,w,h);
            g.globalAlpha=1;
            if(code==='MATRIX') {
                const chars='01RTT△◇1010';
                g.font='bold 16px monospace';
                for(let j=0;j<w/23;j++) {
                    const p=points[j%points.length];
                    const py=(p.u*(h+240)+t*(80+180*p.v))%(h+240);
                    for(let k=0;k<11;k++) {
                        g.globalAlpha=.86-k*.076;
                        g.fillStyle=k===0?'#ffe0b0':'#ff213d';
                        g.fillText(chars[(Math.floor(t*7)+j*3+k)%chars.length],23*j,py-k*18);
                    }
                }
                return;
            }
            const merge=Math.min(1,Math.max(0,(t-.22)/1.9),Math.max(0,(6.1-t)/1.45));
            const mix=merge*merge*(3-2*merge);
            if(code==='BLACKHOLE') {
                const radius=r*.38*mix;
                const glow=g.createRadialGradient(cx,cy,0,cx,cy,radius*2+1);
                glow.addColorStop(0,'#060507');glow.addColorStop(.44,'#070507');
                glow.addColorStop(.5,'#ffcd69');glow.addColorStop(.56,'#ed1b34');glow.addColorStop(1,'#f0182200');
                g.fillStyle=glow;g.fillRect(cx-2*r,cy-2*r,4*r,4*r);
            }
            if(code==='FIRE') {
                const box=mark?.getBoundingClientRect();
                const visible=box && box.top+box.height/2>0 && box.top+box.height/2<h;
                cx=visible?box.left+box.width/2:w/2;cy=visible?box.top+box.height/2:h*.48;
                r=visible?box.width*.44:Math.min(w,h)*.145;
                if(!visible && image.naturalWidth)g.drawImage(image,cx-r,cy-r,r*2,r*2);
            }
            points.forEach((p,i)=>{
                const color=i%4===0?'#ffe286':i%3===0?'#ff8226':'#ff2841';
                let px,py,size=1+2*p.v;
                g.globalAlpha=.88;
                if(code==='FIRE') {
                    const age=(t*(.36+p.u*.35)+p.v)%1;
                    const radial=r*(.68+1.3*age);
                    px=cx+Math.cos(p.a)*radial+Math.sin(t*4+p.a)*9;
                    py=cy+Math.sin(p.a)*radial-r*age*age*1.5;
                    g.globalAlpha=Math.sin(Math.PI*age);
                    size*=1.35-age;
                } else if(code==='GRAVITY') {
                    const dx=x-p.x,dy=y-p.y;
                    const f=.32/(Math.hypot(dx,dy)+30);
                    p.vx=(p.vx+(dx-dy*.6)*f+(p.u*w-p.x)*.00044)*.948;
                    p.vy=(p.vy+(dy+dx*.6)*f+(p.v*h-p.y)*.00044)*.948;
                    p.x+=p.vx*2.2;p.y+=p.vy*2.2;
                    px=p.x;py=p.y;
                    if(Math.hypot(x-px,y-py)<90) {
                        g.strokeStyle='#e6b65142';g.beginPath();g.moveTo(px,py);g.lineTo(x,y);g.stroke();
                    }
                } else {
                    const vortex=code==='BLACKHOLE';
                    const angle=p.a+mix*(2+p.u*3)+t*(vortex?1.4:.45);
                    const span=Math.hypot(w,h)*(.06+.48*p.v);
                    const d=span*(1-mix)+(vortex?r*(.4+((p.u-t*.45+4)%1)**3*2)*mix:0);
                    px=cx+d*Math.cos(angle)+(vortex?0:(p.tx||0)*r*mix);
                    py=cy+d*Math.sin(angle)+(vortex?0:(p.ty||0)*r*mix);
                    if(!vortex) g.globalAlpha=1-Math.max(0,(mix-.84)/.16);
                }
                dot(px,py,size,color);
            });
            if(code==='TRIANGLE' && image.naturalWidth) {
                g.globalAlpha=Math.max(0,(mix-.86)/.14);
                g.drawImage(image,cx-r,cy-r,r*2,r*2);
            }
        }
        if(code==='FIRE') image.onload=()=>{if(canvas.isConnected && motion.matches)paint(3);};
        listen(window,'resize',()=>{resize();if(motion.matches)paint(3);});
        if(motion.matches){paint(3);return;}
        const start=performance.now();
        let last=0;
        function tick(now) {
            if(now-last>=32){paint((now-start)/1000);last=now;}
            frame=requestAnimationFrame(tick);
        }
        frame=requestAnimationFrame(tick);
    }

    window.triangleRoom = {open,stop};
})();
