window.SansuModules = window.SansuModules || {};
window.SansuModules["paper_fold"] = {
  id: "paper_fold",
  title: "かみを おって あなあけ",
  room: "zukei",
  mock: { level: 1, step: 3 },
  difficulty: {
    steps: [
      { step: 1, desc: "折り1回・穴1つ・選択肢2つ" },
      { step: 2, desc: "折り1回・穴1つ・選択肢3つ" },
      { step: 3, desc: "折り1回・穴1つ・選択肢3つ（折り目に近い位置の穴）" },
      { step: 4, desc: "折り2回・穴1〜2つ・選択肢3つ" },
      { step: 5, desc: "折り3回・穴2〜3つ・選択肢4つ" }
    ],
    levels: [
      { level: 1, desc: "半分に1回折って穴1つ" },
      { level: 2, desc: "穴が折り目の上にあり開くとつながる" },
      { level: 3, desc: "四つ折り" },
      { level: 4, desc: "穴が2つ" },
      { level: 5, desc: "三角に折る" },
      { level: 6, desc: "穴の形が変わる（丸→星・半月）" },
      { level: 7, desc: "折る向きが縦と横で混ざる" },
      { level: 8, desc: "見本の模様になるよう穴の位置を選ぶ（作る側）" },
      { level: 9, desc: "2回折り＋穴の形の複合" },
      { level: 10, desc: "開く途中の状態（1回だけ開いた形）を当てる" }
    ]
  },

  mount: function (stage, ctx) {
    "use strict";
    const background = stage.style.background;
    stage.style.background = "radial-gradient(ellipse at 50% 37%, #ffeaf0, #ffd5e3 57%, #ffbfd6)";
    let frame, timer;

    // 折り目を x=0 として作図し、紙全体を回して折る向きを変える。
    function generate(round) {
      const x = [78, 68, 58][round] + ctx.rand(9);
      const y = [-90, 78, -82][round] + ctx.rand(19) - 9;
      const first = [x, y];
      const answer = [first, [-x, y]];
      const single = [first];
      const sameSide = [first, [x, -y]];
      const uneven = [first, round === 2 ? [-137, y] : [-x, -y / 2]];
      const options = [answer, round === 2 ? sameSide : single, round === 0 ? sameSide : uneven];
      for (let i = options.length - 1; i > 0; i--) {
        const j = ctx.rand(i + 1);
        [options[i], options[j]] = [options[j], options[i]];
      }
      return { angle: round * 90, x, y, options, correct: options.indexOf(answer) };
    }

    const styles = `
      <style>
        .pf-card { outline: none; cursor: pointer; }
        .pf-face, .pf-button, .pf-star, .pf-glow {
          transform-box: fill-box;
          transform-origin: center;
        }
        .pf-face { transition: transform .13s; }
        .pf-button { pointer-events: none; animation: pf-arrive .36s cubic-bezier(.2,.85,.3,1.36) both; }
        .pf-card:focus-visible .pf-rim { stroke: #7656db; }
        .pf-card:active .pf-face { transform: translateY(5px) scale(.95); }
        .pf-picked .pf-face { transform: translateY(-4px) scale(1.045); }
        .pf-picked .pf-rim { stroke: #9a65e9; fill: #e5d4ff; }
        .pf-picked .pf-base { fill: #8552c4; }
        .pf-glow { opacity: 0; }
        .pf-lit .pf-glow { animation: pf-shine .95s ease-out both; }
        .pf-lit .pf-face { animation: pf-hop .62s ease-out both; }
        .pf-lit .pf-rim { stroke: #ffb525; fill: #ffed78; }
        .pf-lit .pf-base { fill: #ee8c27; }
        .pf-star { animation: pf-pop .96s ease-out both; }
        @keyframes pf-arrive {
          from { opacity: 0; transform: translateY(30px) scale(.85); }
          to { opacity: 1; transform: none; }
        }
        @keyframes pf-hop {
          0% { transform: scale(1); }
          36% { transform: translateY(-10px) scale(1.09); }
          64% { transform: scale(1.01); }
          100% { transform: translateY(-4px) scale(1.04); }
        }
        @keyframes pf-shine {
          0% { opacity: 0; transform: scale(.7); }
          36%, 75% { opacity: 1; transform: scale(1.08); }
          100% { opacity: .8; transform: scale(1); }
        }
        @keyframes pf-pop {
          0% { transform: scale(0) rotate(-35deg); opacity: 0; }
          33% { transform: scale(1.15) rotate(8deg); opacity: 1; }
          55% { transform: scale(.94) rotate(-6deg); }
          76%, 100% { transform: scale(1); }
        }
      </style>`;

    const art = `
      <defs>
        <linearGradient id="pf-cream" x2=".35" y2="1">
          <stop stop-color="#fff"/><stop offset="1" stop-color="#fff8dc"/>
        </linearGradient>
        <linearGradient id="pf-fold">
          <stop stop-color="#e1ad66" stop-opacity=".4"/>
          <stop offset=".06" stop-color="#ffce8d" stop-opacity=".2"/>
          <stop offset=".22" stop-color="#fff" stop-opacity="0"/>
        </linearGradient>
        <linearGradient id="pf-cut" x2="0" y2="1">
          <stop stop-color="#c65c85"/><stop offset=".28" stop-color="#f694b5"/>
          <stop offset="1" stop-color="#ffc8d9"/>
        </linearGradient>
        <linearGradient id="pf-blue" x2="0" y2="1">
          <stop stop-color="#ccf6ff"/><stop offset="1" stop-color="#83dafe"/>
        </linearGradient>
        <linearGradient id="pf-steel">
          <stop stop-color="#8293b8"/><stop offset=".3" stop-color="white"/>
          <stop offset=".71" stop-color="#becfea"/><stop offset="1" stop-color="#7382a6"/>
        </linearGradient>
        <linearGradient id="pf-turquoise">
          <stop stop-color="#269dd3"/><stop offset=".24" stop-color="#5de9fc"/>
          <stop offset=".62" stop-color="#21cbe8"/><stop offset="1" stop-color="#0986c9"/>
        </linearGradient>
        <linearGradient id="pf-gold" x2="0" y2="1">
          <stop stop-color="#fffb96"/><stop offset=".55" stop-color="#ffe341"/>
          <stop offset="1" stop-color="#ffb626"/>
        </linearGradient>
        <radialGradient id="pf-light">
          <stop offset=".55" stop-color="#ffe549"/>
          <stop offset=".79" stop-color="#fff89b"/>
          <stop offset="1" stop-color="#fff6a1" stop-opacity="0"/>
        </radialGradient>
        <g id="pf-hole">
          <circle cy="2" r="29" fill="white"/>
          <circle r="28" fill="url(#pf-cut)" stroke="#ae5977" stroke-width="3.5"/>
        </g>
        <path id="pf-spark" d="M0 -20 Q2 -2 16 0 Q2 2 0 20 Q-2 2 -16 0 Q-2 -2 0 -20Z"/>
        <g id="pf-plane" stroke-linejoin="round">
          <path d="M-56 -15 59 -32 -13 9Z" fill="white"/>
          <path d="M-13 9 59 -32 -11 34Z" fill="#a64385" opacity=".55"/>
          <path d="M-11 34 -1 14 59 -32Z" fill="#913a81" opacity=".68"/>
          <path d="M-1 14 59 -32 28 43Z" fill="currentColor"/>
        </g>
        <g id="pf-prize" stroke-linejoin="round">
          <path d="M0 -48 15 -16 49 -11 24 13 30 47 0 31 -30 47 -24 13 -49 -11 -15 -16Z"
                stroke="white" stroke-width="16" fill="white"/>
          <path d="M0 -48 15 -16 49 -11 24 13 30 47 0 31 -30 47 -24 13 -49 -11 -15 -16Z"
                stroke="#f39520" stroke-width="6" fill="url(#pf-gold)"/>
          <path d="M-28 -5 -10 -8 -1 -27" fill="none" stroke="#fffde1" stroke-linecap="round" stroke-width="7"/>
        </g>
      </defs>
      <g aria-hidden="true" pointer-events="none">
        <path d="M-95 310 Q80 311 93 214 C104 140 10 203 57 217 Q85 224 144 153
                 M1090 105 C926 67 922 243 971 233 S949 167 891 248"
              fill="none" stroke="white" stroke-width="5" stroke-dasharray="9 13"
              stroke-linecap="round" opacity=".78"/>
        <use href="#pf-plane" transform="translate(171 114) rotate(-9)" color="#ff86ac" opacity=".82"/>
        <use href="#pf-plane" transform="translate(850 258) scale(-.85 .85) rotate(9)" color="#af97f1" opacity=".8"/>
        <g fill="white" opacity=".88">
          <use href="#pf-spark" transform="translate(63 77) scale(.65)"/>
          <use href="#pf-spark" transform="translate(231 256)"/>
          <use href="#pf-spark" transform="translate(114 366) scale(.77)"/>
          <use href="#pf-spark" transform="translate(794 78) scale(1.12)"/>
          <use href="#pf-spark" transform="translate(915 359) scale(.82)"/>
          <circle cx="205" cy="280" r="5"/><circle cx="968" cy="310" r="4"/>
          <circle cx="825" cy="104" r="5"/><circle cx="83" cy="118" r="4"/>
        </g>
      </g>`;

    const punch = `
      <g class="pf-punch" stroke-linejoin="round" stroke-width="4">
        <path d="M-28 -54H28V-3C28 19 -28 19 -28 -3Z" fill="url(#pf-steel)" stroke="#625f8f"/>
        <path d="M-45 -81H45V-46C45 -8 -45 -8 -45 -46Z" fill="url(#pf-turquoise)" stroke="#1177ac"/>
        <path d="M-47 -63C-47 -24 47 -24 47 -63V-50C47 -11 -47 -11 -47 -50Z"
              fill="url(#pf-gold)" stroke="#e78c34"/>
        <ellipse cy="-81" rx="45" ry="27" fill="#83f5fc" stroke="#1177ac"/>
        <path d="M-29 -82Q-21 -95 -2 -95" fill="none" stroke="white" stroke-width="8" stroke-linecap="round"/>
        <circle cx="11" cy="-94" r="3.5" fill="white"/>
      </g>`;

    function card(holes, index, angle) {
      return `
        <g transform="translate(${205 + 295 * index} 563)" class="pf-card" tabindex="0"
           role="button" aria-label="${index + 1}">
          <rect x="-124" y="-111" width="248" height="232" rx="32" fill="transparent"/>
          <g class="pf-button">
            <rect class="pf-glow" x="-180" y="-174" width="360" height="348" fill="url(#pf-light)"/>
            <g class="pf-face">
              <rect x="-124" y="-96" width="248" height="222" rx="33" fill="#bb5176" opacity=".19"/>
              <rect class="pf-base" x="-124" y="-103" width="248" height="223" rx="33" fill="#248ac3"/>
              <rect class="pf-rim" x="-121" y="-109" width="242" height="217" rx="30"
                    fill="url(#pf-blue)" stroke="#36b3e3" stroke-width="6"/>
              <rect x="-116" y="-104" width="232" height="207" rx="25"
                    fill="none" stroke="white" stroke-opacity=".72" stroke-width="4"/>
              <rect x="-90" y="-85" width="180" height="180" rx="4" fill="#4973a4" opacity=".25"/>
              <g transform="scale(.47) rotate(${angle})">
                <rect x="-190" y="-190" width="380" height="380" rx="6"
                      fill="url(#pf-cream)" stroke="#d6af8a" stroke-width="5"/>
                <path d="M0 -187V187" stroke="#e5bd98" stroke-width="5" stroke-dasharray="14 10"/>
                ${holes.map(([x, y]) => `<use href="#pf-hole" transform="translate(${x} ${y}) rotate(${-angle})"/>`).join("")}
              </g>
            </g>
          </g>
        </g>`;
    }

    function sheet({ angle, x, y }) {
      const hole = `<g transform="translate(${x} ${y})">
          <use class="pf-cut" href="#pf-hole" transform="rotate(${-angle})" visibility="hidden"/>
        </g>`;
      const half = `<path d="M0 -190H185Q190 -190 190 -185V185Q190 190 185 190H0"
                          fill="url(#pf-cream)" stroke="#cb936f" stroke-width="3" stroke-linejoin="round"/>`;
      return `
        <g class="pf-paper" aria-hidden="true">
          <g style="filter: drop-shadow(0 6px 0 #c1647659) drop-shadow(0 9px 9px #ab4c6729)">
            <g transform="rotate(${angle})">
              <g class="pf-pivot">
                ${half}${hole}
                <g class="pf-flap">
                  ${half}
                  <rect class="pf-shade" y="-190" width="190" height="380" fill="#e6aa60"/>
                  <g class="pf-edge">
                    <rect y="-190" width="190" height="380" fill="url(#pf-fold)"/>
                    <path d="M0 -190V190" stroke="#cb936f" stroke-width="3"/>
                  </g>
                  ${hole}
                </g>
                <path class="pf-crease" d="M0 -189V189" stroke="#d4a175" stroke-width="3"
                      fill="none" stroke-dasharray="12 8"/>
              </g>
            </g>
          </g>
          <g transform="rotate(${angle}) translate(${x - 95} ${y}) rotate(${-angle})">
            <ellipse class="pf-shadow" rx="44" ry="27" fill="#854061"/>
            ${punch}
            <g class="pf-impact" stroke="#ffb01e" stroke-width="7" stroke-linecap="round">
              <path d="M-43 -7 -62 -12 M-37 23 -52 33 M0 44V59 M37 23 52 33 M43 -7 62 -12"/>
            </g>
          </g>
        </g>`;
    }

    const prizes = `
      <g class="pf-prizes" display="none" pointer-events="none" aria-hidden="true">
        ${[[222, 273, -15, .96], [766, 158, 16, 1], [257, 149, 11, .42], [748, 291, -12, .46]]
          .map(([x, y, tilt, scale]) => `
            <g transform="translate(${x} ${y}) rotate(${tilt}) scale(${scale})">
              <use class="pf-star" href="#pf-prize"/>
            </g>`).join("")}
      </g>`;

    function animate(duration, draw, done) {
      const start = performance.now();
      function tick(now) {
        const ms = Math.min(duration, Math.max(0, now - start));
        draw(ms);
        if (ms < duration) frame = requestAnimationFrame(tick);
        else done();
      }
      tick(start);
    }

    function ease(ms, start, length) {
      const u = Math.max(0, Math.min(1, (ms - start) / length));
      return u * u * (3 - 2 * u);
    }

    function stop() {
      cancelAnimationFrame(frame);
      clearTimeout(timer);
    }

    function startRound(roundIndex) {
      stop();
      const problem = generate(roundIndex);
      stage.innerHTML = styles + art + sheet(problem) + `
        <g class="pf-options" display="none">
          ${problem.options.map((holes, i) => card(holes, i, problem.angle)).join("")}
        </g>` + prizes;
      const get = name => stage.querySelector(".pf-" + name);
      const paper = get("paper"), pivot = get("pivot"), flap = get("flap");
      const flapHole = flap.querySelector(".pf-cut");
      const shade = get("shade"), edge = get("edge"), crease = get("crease");
      const tool = get("punch"), shadow = get("shadow"), impact = get("impact");
      const options = get("options"), cards = options.querySelectorAll(".pf-card");
      let ready = false, punched = false;

      // 動く半面を折り目の周りに倒す。開くときは同じ角度を逆にたどる。
      function fold(amount, centered, height) {
        const angle = Math.PI * amount;
        const lift = Math.sin(angle);
        paper.setAttribute("transform", `translate(500 ${height})`);
        pivot.setAttribute("transform", `translate(${-95 * centered} 0)`);
        flap.setAttribute("transform", `matrix(${-Math.cos(angle)} ${-.13 * lift} 0 1 0 0)`);
        if (problem.angle === 90) {
          flapHole.setAttribute("transform", amount < .5 ? "rotate(90)" : "rotate(-90)");
        }
        shade.setAttribute("opacity", .34 * lift);
        edge.setAttribute("opacity", amount);
        crease.setAttribute("opacity", punched ? 1 : Math.min(1, amount * 6));
        crease.setAttribute("transform", `translate(${7 * amount} 0)`);
      }

      animate(3550, ms => {
        const move = ease(ms, 1910, 470);
        fold(ease(ms, 950, 960), move, 360 - 140 * move);
        const down = ease(ms, 2370, 620) - ease(ms, 3130, 420);
        tool.setAttribute("transform", `translate(0 ${-500 * (1 - down)})`);
        shadow.setAttribute("opacity", .24 * down ** 5);
        if (ms >= 2990 && !punched) {
          punched = true;
          stage.querySelectorAll(".pf-cut").forEach(hole => hole.removeAttribute("visibility"));
        }
        const flash = ease(ms, 2990, 350);
        impact.setAttribute("opacity", punched ? 1 - flash : 0);
        impact.setAttribute("transform", `scale(${.78 + .55 * flash})`);
      }, () => {
        options.removeAttribute("display");
        ready = true;
      });

      function choose(index) {
        if (!ready || !stage.contains(options)) return;
        ready = false;
        const correct = index === problem.correct;
        ctx.firstAnswer(correct);
        cards[index].classList.add("pf-picked");
        options.setAttribute("pointer-events", "none");
        cards.forEach(item => item.removeAttribute("tabindex"));
        animate(1310, ms => {
          fold(1 - ease(ms, 270, 1040), 1 - ease(ms, 0, 270), 220);
        }, () => {
          cards[problem.correct].classList.add("pf-lit");
          if (correct) get("prizes").removeAttribute("display");
          timer = setTimeout(() => ctx.roundDone(), 1250);
        });
      }

      cards.forEach((item, index) => {
        item.addEventListener("click", () => choose(index));
        item.addEventListener("keydown", event => {
          if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            if (!event.repeat) choose(index);
          }
        });
      });
    }

    function destroy() {
      stop();
      stage.replaceChildren();
      stage.style.background = background;
    }

    return { startRound, destroy };
  }
};
