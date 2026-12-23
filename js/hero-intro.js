// Hero only. The header, favicon and search previews always use the original logo.
(() => {
    'use strict';

    const mark = document.querySelector('.home-image .hero-mark');
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (!mark || !('IntersectionObserver' in window)) return;
    const replay = mark.querySelector('.hero-replay');

    // Keep the artwork local so this also works when index.html is opened via file://.
    const template = document.createElement('template');
    template.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 -10 512 512"
     class="hero-intro" aria-hidden="true" focusable="false">
  <defs>
    <linearGradient id="rt-red" gradientUnits="userSpaceOnUse" x1="165" y1="332" x2="326" y2="54">
      <stop stop-color="#610019"/>
      <stop offset=".31" stop-color="#c90029"/>
      <stop offset=".66" stop-color="#ff1531"/>
      <stop offset="1" stop-color="#ff2720"/>
    </linearGradient>
    <linearGradient id="rt-silk" gradientUnits="userSpaceOnUse" x1="150" y1="155" x2="234" y2="204">
      <stop stop-color="#ffac72" stop-opacity=".55"/>
      <stop offset=".09" stop-color="#ff7045" stop-opacity=".45"/>
      <stop offset=".43" stop-color="#ff4326" stop-opacity="0"/>
      <stop offset="1" stop-color="#830012" stop-opacity=".35"/>
    </linearGradient>
    <radialGradient id="rt-light" gradientUnits="userSpaceOnUse" cx="245" cy="37" r="122">
      <stop stop-color="#ff542e"/>
      <stop offset="1" stop-color="#ff4120" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="rt-glint" gradientUnits="userSpaceOnUse" x1="106" y1="259" x2="278" y2="24">
      <stop stop-color="#ff2749" stop-opacity="0"/>
      <stop offset=".56" stop-color="#ff9064" stop-opacity=".47"/>
      <stop offset=".81" stop-color="#ffdb9b" stop-opacity=".71"/>
      <stop offset="1" stop-color="#ff7a37" stop-opacity="0"/>
    </linearGradient>
    <linearGradient id="rt-web-red" xlink:href="#rt-red" gradientTransform="rotate(120 256 292)"/>
    <linearGradient id="rt-web-silk" xlink:href="#rt-silk" gradientTransform="rotate(120 256 292)"/>
    <radialGradient id="rt-web-light" xlink:href="#rt-light" gradientTransform="rotate(120 256 292)"/>
    <linearGradient id="rt-web-glint" xlink:href="#rt-glint" gradientTransform="rotate(120 256 292)"/>
    <linearGradient id="rt-games-red" xlink:href="#rt-red" gradientTransform="rotate(240 256 292)"/>
    <linearGradient id="rt-games-silk" xlink:href="#rt-silk" gradientTransform="rotate(240 256 292)"/>
    <radialGradient id="rt-games-light" xlink:href="#rt-light" gradientTransform="rotate(240 256 292)"/>
    <linearGradient id="rt-games-glint" xlink:href="#rt-glint" gradientTransform="rotate(240 256 292)"/>
    <linearGradient id="rt-edge" x1="0" y1="0" x2=".5" y2="1">
      <stop stop-color="#ff5f47" stop-opacity="0"/>
      <stop offset=".65" stop-color="#ff8a5d" stop-opacity=".68"/>
      <stop offset="1" stop-color="#ffad5f" stop-opacity="0"/>
    </linearGradient>

    <radialGradient id="rt-ember" gradientUnits="userSpaceOnUse" cx="244" cy="249" r="145">
      <stop stop-color="#ffed91"/>
      <stop offset=".28" stop-color="#ffab26"/>
      <stop offset=".58" stop-color="#ff4624"/>
      <stop offset=".8" stop-color="#ff1e17" stop-opacity=".92"/>
      <stop offset="1" stop-color="#ff2715" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="rt-flame" gradientUnits="userSpaceOnUse" x1="250" y1="213" x2="267" y2="308">
      <stop stop-color="#ffdf65"/>
      <stop offset=".35" stop-color="#ffb91f"/>
      <stop offset=".69" stop-color="#ff841b"/>
      <stop offset="1" stop-color="#ff301b"/>
    </linearGradient>

    <!-- End poses match the static red-triangle.svg. -->
    <path id="rt-apps-fold" fill-rule="evenodd" d="
        M173 115 L216 40 Q233 10 261 26 L303 50 Q331 66 315 94 L290 137
        C258 189 198 192 208 255 Q186 234 201 198 C158 257 109 341 191.05 357.5
        C137.93 357.5 36.32 351.5 173 115Z
        M178 151 L225 57 Q236 35 256 46 L286 63 Q305 74 293 94
        L278 118 Q296 84 280 75 Q275 72 272 77 Q269 82 263 79 L245 68 Q240 65 242 60 C245 53 238 57 230 70Z"/>
    <path id="rt-games-fold" fill-rule="evenodd" d="
        M175 432 C112 432 105 477 62 477 C7 477 14 390 46 335 L173 115
        C58 339 131 347 191.05 357.5
        C251 368 207 337 174 265 C220 321 276 307 312 246 C300 304 224 356 270 362
        C294 365 333 346 345 315 C387 388 337 432 265 432Z
        M78 354 Q78 350 82 350H90 Q94 350 94 354V364 Q94 369 99 369H109 Q113 369 113 373V381
        Q113 385 109 385H99 Q94 385 94 390V400 Q94 404 90 404H82 Q78 404 78 400V390
        Q78 385 73 385H63 Q59 385 59 381V373 Q59 369 63 369H73 Q78 369 78 364Z
        M65 456 C92 415 148 443 159 367 C136 419 82 399 65 456Z"/>
    <path id="rt-web-fold" fill-rule="evenodd" d="
        M303 50 C325 63 327 81 362 141 L477 340 C521 415 450 501 370 459 C334 440 298 432 248 432
        L316 389 Q367 380 345 315
        C311 279 337 235 306 209 Q301 240 276 251 C293 213 253 193 276 141 L267 139 L307 86Z
        M339 272 C364 332 444 285 464 365 C477 417 435 455 387 445 C457 440 468 351 404 335 C365 325 349 322 339 272Z
        M365 399 C359 373 376 347 396 344 Q381 362 385 392Z
        M399 386 Q395 362 409 346 Q424 349 434 364 Q417 379 399 386Z
        M404 400 Q423 392 439 377 Q446 407 419 425 Q410 415 404 400Z
        M371 412 L390 405 Q395 419 408 431 Q385 432 371 412Z"/>
    <linearGradient id="rt-phone-paint" x1=".1" y1="0" x2=".6" y2="1">
      <stop stop-color="#ff8054"/><stop offset=".36" stop-color="#ff2036"/>
      <stop offset=".8" stop-color="#e90822"/><stop offset="1" stop-color="#ff6531"/>
    </linearGradient>
    <linearGradient id="rt-pad-paint" x1=".1" y1="0" x2=".5" y2="1">
      <stop stop-color="#ff7647"/><stop offset=".33" stop-color="#ff1936"/>
      <stop offset=".76" stop-color="#cd0025"/><stop offset="1" stop-color="#ff4822"/>
    </linearGradient>
    <linearGradient id="rt-globe-paint" x1=".25" y1="0" x2=".7" y2="1">
      <stop stop-color="#ffad55"/><stop offset=".35" stop-color="#ff452d"/>
      <stop offset=".72" stop-color="#fa0a30"/><stop offset="1" stop-color="#ff8336"/>
    </linearGradient>
    <radialGradient id="rt-corona">
      <stop stop-color="#ffcb51"/><stop offset=".2" stop-color="#ff6c1e" stop-opacity=".7"/>
      <stop offset="1" stop-color="#ff2000" stop-opacity="0"/>
    </radialGradient>
  </defs>

  <g id="rt-orbit">
    <g id="rt-trails" fill="none" stroke-linecap="round" stroke="#ffab47">
      <path d="M131 184 Q164 117 243 108" stroke-width="2"/>
      <path d="M189 125 Q217 113 243 108" stroke="#ffe78d" stroke-width="3"/>
      <path d="M397 218 Q421 281 384 339" stroke-width="2"/>
      <path d="M405 290 Q400 316 384 339" stroke="#ffe78d" stroke-width="3"/>
      <path d="M242 394 Q163 391 126 331" stroke-width="2"/>
      <path d="M157 365 Q139 350 126 331" stroke="#ffe78d" stroke-width="3"/>
    </g>
    <g id="rt-web">
      <use xlink:href="#rt-web-fold" fill="url(#rt-web-red)"/>
      <use xlink:href="#rt-web-fold" fill="url(#rt-web-silk)"/>
      <use xlink:href="#rt-web-fold" fill="url(#rt-web-light)"/>
      <path class="glint" fill="url(#rt-web-glint)" d="M322 84 C360 161 457 307 476 347 C512 422 440 482 381 460 C421 473 509 427 461 336 C420 260 367 163 322 84Z"/>
      <use class="paint" xlink:href="#rt-web-fold" fill="url(#rt-globe-paint)"/>
      <g class="details">
        <g fill="none" stroke="url(#rt-globe-paint)" stroke-width="11">
          <ellipse cx="405" cy="387" rx="73" ry="73"/>
          <path id="rt-meridians" stroke="#ff4934"/>
          <path d="M340 356 Q405 371 470 356 M340 418 Q405 403 470 418" stroke-width="8" stroke="#ff5431"/>
        </g>
        <path d="M336 368 A72 72 0 0 1 410 315" fill="none" stroke-width="3" stroke="#ffdf91" stroke-linecap="round"/>
      </g>
    </g>
    <g id="rt-games">
      <use xlink:href="#rt-games-fold" fill="url(#rt-games-red)"/>
      <use xlink:href="#rt-games-fold" fill="url(#rt-games-silk)"/>
      <use xlink:href="#rt-games-fold" fill="url(#rt-games-light)"/>
      <use xlink:href="#rt-games-fold" fill="url(#rt-ember)"/>
      <path class="glint" fill="url(#rt-games-glint)" d="M26 399 C19 445 39 479 75 472 C41 465 39 425 47 387 C54 350 75 327 101 326 C68 321 33 351 26 399Z"/>
      <use class="paint" xlink:href="#rt-games-fold" fill="url(#rt-pad-paint)"/>
      <g class="details">
        <path d="M61 385 C75 311 96 315 129 321 Q154 328 174 322 C205 311 229 320 238 353 Q218 322 187 331 Q157 339 121 329 C93 321 77 340 61 385Z" fill="#ffcf85" opacity=".7"/>
        <path d="M135 334 Q154 337 174 334" fill="none" stroke="#8e0412" stroke-width="5" stroke-linecap="round"/>
        <path fill="#ff994c" d="M231 436 Q233 417 206 396 Q240 409 231 436Z"/>
        <g fill="#370915" stroke="#ff9f64" stroke-width="2.5">
          <circle cx="201" cy="346" r="8"/><circle cx="201" cy="380" r="8"/>
          <circle cx="184" cy="363" r="8"/><circle cx="218" cy="363" r="8"/>
        </g>
        <circle cx="201" cy="346" r="5" fill="#ffd569"/>
        <circle cx="218" cy="363" r="5" fill="#ff8040"/>
        <rect x="143" y="386" width="20" height="4" rx="2" fill="#ff9e45"/>
      </g>
    </g>
    <g id="rt-apps">
      <use xlink:href="#rt-apps-fold" fill="url(#rt-red)"/>
      <use xlink:href="#rt-apps-fold" fill="url(#rt-silk)"/>
      <use xlink:href="#rt-apps-fold" fill="url(#rt-light)"/>
      <path class="glint" fill="url(#rt-glint)" d="M106 253 C118 210 149 166 219 40 Q233 15 260 29 L297 50 Q239 18 216 64 C151 178 158 225 106 253Z"/>
      <use class="paint" xlink:href="#rt-apps-fold" fill="url(#rt-phone-paint)"/>
      <g class="details">
        <path d="M211 150V37Q211 23 224 23H287 Q301 23 301 37V153" fill="none" stroke="#8e001d" stroke-width="5"/>
        <rect x="213" y="25" width="86" height="154" rx="12" fill="#1a1018"/>
        <rect x="227" y="69" width="25" height="25" rx="7" fill="url(#rt-phone-paint)"/>
        <rect x="260" y="69" width="25" height="25" rx="7" fill="#ffb738" transform="rotate(15 272 81)"/>
        <rect x="227" y="102" width="25" height="25" rx="7" fill="url(#rt-pad-paint)"/>
        <rect x="260" y="102" width="25" height="25" rx="7" fill="url(#rt-phone-paint)"/>
        <rect x="235" y="23" width="42" height="11" rx="5" fill="#ff5d38"/>
        <rect x="241" y="165" width="30" height="4" rx="2" fill="#ffcf80"/>
        <path d="M205 72V37Q205 17 224 17H273" stroke="#ffce89" stroke-width="3" fill="none" opacity=".8"/>
      </g>
    </g>

    <g id="rt-spark">
      <path fill="url(#rt-flame)" d="M261 209 C235 246 285 252 258 279 C226 304 197 254 261 209Z"/>
      <path fill="#fff8b4" opacity=".6" d="M261 209 C235 246 285 252 258 279 C272 258 226 246 261 209Z"/>
    </g>
    <g id="rt-highlights">
      <path fill="url(#rt-edge)" d="M334 250 C350 324 430 266 461 350 C435 286 345 330 334 250Z"/>
      <path fill="url(#rt-edge)" d="M78 465 C101 429 152 439 169 376 C152 448 104 430 78 465Z"/>
    </g>
  </g>
  <circle id="rt-flash" cx="245" cy="264" r="94" fill="url(#rt-corona)"/>
</svg>`;
    const svg = template.content.firstElementChild;
    const part = id => svg.querySelector('#rt-' + id);
    const ring = part('orbit');
    const trails = part('trails');
    const meridians = part('meridians');
    const spark = part('spark');
    const flash = part('flash');
    const highlights = part('highlights');

    // Coordinates correspond to the final Bézier commands in each fold.
    // The intermediate contours guide the unfolding edges around the other icons.
    const poses = [
        {
            id: 'web', x: 405, y: 387, dx: -15, dy: -44, tilt: -22, phase: 0,
            start: `M405 309 C432 309 455 322 468 341 L470 344 C495 381 483 430 445 454 C419 470 385 468 361 451 L346 438 Q334 426 330 408 C327 397 326 387 328 373 Q330 358 339 345 C352 324 373 313 390 311 L396 309.5 L405 309Z
                    M369 330 C401 304 470 327 472 387 C473 423 428 458 397 453 C428 458 473 423 472 387 C470 327 401 304 369 330Z
                    M341 380 C343 353 363 329 398 322 Q397 346 397 380Z
                    M397 380 Q394 342 400 322 Q462 322 470 380 Q440 380 397 380Z
                    M397 394 Q430 394 470 394 Q462 452 400 452 Q394 432 397 394Z
                    M341 394 L397 394 Q397 429 398 452 Q346 446 341 394Z`,
            middle: `M343 192 C369 212 385 249 406 271 L471 347 C507 405 454 489 394 462 C354 457 317 432 299 431 L337 413 Q352 393 346 354 C326 322 327 282 318 262 Q314 261 311 264 C310 236 311 192 322 185 L327 182 L343 192Z
                     M357 314 C395 323 445 295 469 377 C478 415 429 452 394 448 C471 429 466 342 411 333 C387 329 373 328 357 314Z`
        },
        {
            id: 'games', x: 155, y: 384, dx: -34, dy: -41, tilt: -11, phase: 2,
            start: `M140 409 C116 409 106 454 77 454 C40 454 53 385 69 346 L73 337 C81 321 96 315 112 315 C130 315 139 321 155 321 C175 321 179 315 200 315 C235 315 237 342 249 377 C272 460 239 467 211 442 C197 427 191 409 171 409Z
                    M100 342 Q100 338 104 338H110 Q114 338 114 342V352 Q114 355 117 355H127 Q131 355 131 359V365 Q131 369 127 369H117 Q114 369 114 372V382 Q114 386 110 386H104 Q100 386 100 382V372 Q100 369 97 369H87 Q83 369 83 365V359 Q83 355 87 355H97 Q100 355 100 352Z
                    M73 439 C89 414 99 424 114 398 C85 414 82 407 73 439Z`,
            middle: `M158 417 C116 419 113 466 68 466 C21 466 36 387 54 343 L114 232 C102 293 111 326 156 339 C187 348 193 334 166 303 C209 325 239 307 265 281 C262 303 238 349 269 361 C287 369 307 361 306 344 C311 396 266 418 221 417Z`
        },
        {
            id: 'apps', x: 256, y: 102, dx: 0, dy: 4, tilt: 12, phase: 4,
            start: `M201 97 L201 35 Q201 13 223 13 L289 13 Q311 13 311 35 L311 125 C311 148 311 158 311 169 Q311 191 289 191 C265 191 215 198 205 183 C200 178 201 157 201 97Z
                    M213 161 L213 36 Q213 25 225 25 L287 25 Q299 25 299 36 L299 160 Q299 169 296 174 Q292 179 279 179 Q271 179 267 179 L245 179 Q239 179 230 179 C213 179 213 178 213 161Z`,
            middle: `M176 110 L203 42 Q216 9 244 20 L298 38 Q324 49 315 77 L292 144 C279 183 235 194 228 209 Q216 204 218 194 C190 217 173 248 164 268 C119 254 138 203 176 110Z
                     M176 162 L211 58 Q220 29 244 37 L284 50 Q307 57 297 88 L280 133 Q276 141 271 138 Q265 136 263 132 Q260 128 252 126 L229 120 Q221 117 214 119 C197 120 187 135 176 162Z`
        }
    ];

    const pieces = poses.map(pose => {
        const group = part(pose.id);
        const path = part(pose.id + '-fold');
        return {
            ...pose, group, path,
            details: group.querySelector('.details'),
            paint: group.querySelector('.paint'),
            glint: group.querySelector('.glint'),
            shape: morph(pose.start, pose.middle, path.getAttribute('d'))
        };
    });

    const floatSeconds = 2;
    const splitSeconds = 1.8;
    const windupStart = 1.7;
    const timelineEnd = 5;
    const mergeSeconds = timelineEnd - windupStart;
    function ease(time, start, end) {
        const x = Math.max(0, Math.min(1, (time - start) / (end - start)));
        return x * x * (3 - 2 * x);
    }

    // The matching path commands let each control point travel through its
    // own intermediate pose. Unspecified points take the direct route.
    function morph(start, middle, end) {
        const numbers = /-?\d+(?:\.\d+)?/g;
        const from = start.match(numbers).map(Number);
        const via = middle.match(numbers).map(Number);
        const to = end.match(numbers).map(Number);
        const offsets = via.map((v, i) => v - (from[i] + to[i]) / 2);
        return p => {
            if (p === 0) return start;
            if (p === 1) return end;
            let i = 0;
            return end.replace(numbers, () => {
                const value = from[i] + (to[i] - from[i]) * p + (offsets[i] || 0) * 4 * p * (1 - p);
                i++;
                return value.toFixed(2);
            });
        };
    }

    // Project four rotating lines of longitude onto the face of the globe.
    function longitude(time) {
        let path = '';
        for (let i = 0; i < 4; i++) {
            const angle = ((i + time * 1.25) % 4 - 2) * Math.PI / 4;
            const x = (405 + 96 * Math.sin(angle)).toFixed(2);
            path += `M405 314 C${x} 332 ${x} 442 405 460`;
        }
        return path;
    }

    let splitDuration = 0;
    let startOffset = 0;
    let separated = false;
    function render(seconds) {
        // Reverse the same contours on replay. The icons keep floating and
        // the globe keeps turning forward even when the orbit is reversed.
        const time = seconds < splitDuration
            ? timelineEnd - mergeSeconds * seconds / splitDuration
            : windupStart + Math.max(0, seconds - splitDuration - floatSeconds);
        if (startOffset) {
            const offset = startOffset * (1 - ease(seconds, 0, .8));
            svg.style.transform = offset ? 'translateY(' + offset + 'px)' : '';
            if (!offset) startOffset = 0;
        }
        const orbit = ease(time, 1.95, 4.18);
        const windup = ease(time, windupStart, 2.15) * (1 - ease(time, 2.15, 2.55));
        const spin = -360 * (1 - orbit) - 6 * windup;
        const tuck = ease(time, 1.96, 2.78) * (1 - ease(time, 3.6, 4.45));
        const ignite = ease(time, 4.12, 4.78);
        const flare = 4 * ignite * (1 - ignite);
        const scale = 1 - .19 * tuck + .035 * (ignite - ease(time, 4.44, timelineEnd));

        ring.setAttribute('transform', `translate(256 246) scale(${scale}) rotate(${spin}) translate(-256 -246)`);
        trails.setAttribute('opacity', .68 * ease(time, 2.05, 2.7) * (1 - ease(time, 3.25, 3.93)));
        if (time < 3.75) meridians.setAttribute('d', longitude(seconds));

        // Keep the faces upright through the orbit, then align each one with its fold.
        const counterTurn = -spin * (1 - ease(time, 3, 3.9));
        for (const piece of pieces) {
            const { phase, x, y, dx, dy, tilt, group, path, shape } = piece;
            const progress = ease(time, 3.34 + phase * .02, 4.5 + phase * .012);
            const free = 1 - progress;
            const wave = seconds * 2.35 + phase;
            const tx = (dx + 4 * Math.sin(wave)) * free;
            const ty = (dy + 10 * Math.cos(wave)) * free;
            const angle = counterTurn + (tilt + 4 * Math.sin(wave)) * free;
            group.setAttribute('transform', `translate(${tx} ${ty}) rotate(${angle} ${x} ${y})`);
            if (!separated || time >= 3.3) {
                path.setAttribute('d', shape(progress));
                piece.details.setAttribute('opacity', 1 - ease(time, 3.3, 3.74));
                piece.paint.setAttribute('opacity', 1 - ease(time, 3.7, 4.34));
                piece.glint.setAttribute('opacity', ease(time, 4.12, 4.55));
            }
        }

        separated = time < 3.3;
        spark.setAttribute('opacity', ignite);
        spark.setAttribute('transform', `translate(245 292) scale(${ignite + .15 * flare}) translate(-245 -292)`);
        flash.setAttribute('opacity', flare * .62);
        highlights.setAttribute('opacity', ease(time, 4.15, 4.5));
        svg.classList.toggle('assembled', time >= 4.4);
    }

    // Only count visible frames. On narrow screens the hero can start below the fold.
    let visible = false;
    let elapsed = 0;
    let lastTime;
    let request;
    const observer = new IntersectionObserver(([entry]) => {
        visible = entry.intersectionRatio >= .4;
        syncPlayback();
    }, { threshold: .4 });

    function finish() {
        cancelAnimationFrame(request);
        observer.disconnect();
        document.removeEventListener('visibilitychange', syncPlayback);
        svg.remove();
        mark.classList.remove('assembling');
        replay.hidden = motion.matches;
        replay.removeAttribute('aria-disabled');
    }

    function tick(now) {
        if (lastTime !== undefined) elapsed += (now - lastTime) / 1000;
        lastTime = now;
        if (elapsed >= splitDuration + floatSeconds + mergeSeconds) {
            finish();
            return;
        }
        render(elapsed);
        request = requestAnimationFrame(tick);
    }

    function syncPlayback() {
        cancelAnimationFrame(request);
        lastTime = undefined;
        if (visible && !document.hidden) request = requestAnimationFrame(tick);
    }

    function play(split) {
        if (motion.matches || svg.isConnected) return;
        visible = false;
        elapsed = 0;
        lastTime = undefined;
        separated = false;
        splitDuration = split ? splitSeconds : 0;
        // Match the floating logo's current height before swapping in the SVG.
        startOffset = split ? mark.querySelector('#photo1').getBoundingClientRect().top
            - mark.getBoundingClientRect().top : 0;
        svg.style.transform = '';
        render(0);
        replay.setAttribute('aria-disabled', 'true');
        mark.append(svg);
        mark.classList.add('assembling');
        observer.observe(mark);
        document.addEventListener('visibilitychange', syncPlayback);
    }

    replay.addEventListener('click', () => play(true));
    motion.addEventListener('change', finish);
    play(false);
})();
