window.SansuModules = window.SansuModules || {};
window.SansuModules["same_length_trains"] = {
  id: "same_length_trains",
  title: "おなじ ながさの れっしゃ",
  room: "kazu",
  mock: { level: 2, step: 3 },
  difficulty: {
    steps: [
      { step: 1, desc: "見本の長さ4〜6・棒は2色・使う棒は2本まで" },
      { step: 2, desc: "見本の長さ6〜8・棒は3色・使う棒は3本まで" },
      { step: 3, desc: "見本の長さ7〜10・棒は4色・使う棒は4本まで" },
      { step: 4, desc: "見本の長さ10〜14・棒は5色・使う棒は5本まで・長さの近いダミー棒あり" },
      { step: 5, desc: "見本の長さ14〜20・棒は6色・使う棒は6本まで" }
    ],
    levels: [
      { level: 1, desc: "同じ色の棒だけで同じ長さにする" },
      { level: 2, desc: "2色まで混ぜてよい" },
      { level: 3, desc: "見本が一瞬で隠れる（覚えて作る）" },
      { level: 4, desc: "本数の指定（ちょうど3本で作る）" },
      { level: 5, desc: "使えない色がある" },
      { level: 6, desc: "末尾の隙間を埋める最後の1本を当てる" },
      { level: 7, desc: "2本の列車を同時に同じ長さにする" },
      { level: 8, desc: "作り方を全部探す（複数解の数え上げ）" },
      { level: 9, desc: "見本が2段になり合計の長さを合わせる" },
      { level: 10, desc: "長さの違う棒だけで作る等の複合条件" }
    ]
  },

  mount: function (stage, ctx) {
    "use strict";
    const unit = 64, start = 156, upper = 190, lower = 422;
    const paletteY = 544, slotY = 100;
    const colors = [
      { name: "しろ", top: "#ffffff", base: "#f7f5e8", edge: "#8593a2" },
      { name: "あか", top: "#ff7963", base: "#ff453d", edge: "#c53030" },
      { name: "きみどり", top: "#c0ed53", base: "#92d129", edge: "#579b22" },
      { name: "ピンク", top: "#ff9fd3", base: "#fa69b2", edge: "#cc4185" }
    ];
    // L2 の見本は2色で作る。自分の列車の判定には合計の長さだけを使う。
    const samples = {
      7: [[3, 4], [1, 3, 3], [2, 2, 3]],
      8: [[2, 2, 4], [2, 3, 3]],
      9: [[1, 4, 4]],
      10: [[2, 4, 4], [3, 3, 4]]
    };
    let remaining = [], target, train, cars, answered, locked, timer;

    function generate(roundIndex) {
      if (roundIndex === 0 || !remaining.length) remaining = [7, 8, 9, 10];
      target = remaining.splice(ctx.rand(remaining.length), 1)[0];
      const rods = ctx.pick(samples[target]).slice();
      for (let i = rods.length - 1; i > 0; i--) {
        const j = ctx.rand(i + 1);
        [rods[i], rods[j]] = [rods[j], rods[i]];
      }
      return rods;
    }

    const styles = `
      <style>
        .st-button, .st-face, .st-train, .st-star, .st-car {
          transform-box: fill-box;
          transform-origin: center;
        }
        .st-button { cursor: pointer; outline: none; }
        .st-button:focus-visible .st-hit { stroke: #1374ba; stroke-width: 4; }
        .st-button:active .st-face { transform: translateY(5px) scale(.97); }
        .st-button:active .st-car { opacity: .68; }
        .st-car { animation: st-join .2s ease-out; }
        .st-miss { animation: st-shake .34s ease-in-out; }
        .st-miss .st-button:last-child .st-car {
          animation: st-return .3s .34s ease-in both;
        }
        .st-win .st-train { animation: st-hop .56s ease-out; }
        .st-star { opacity: 0; }
        .st-win .st-star { animation: st-shine .85s both; }
        .st-win .st-guide { stroke: #ffbd21; stroke-dasharray: none; }
        @keyframes st-join {
          from { transform: translateY(-22px); }
          65% { transform: translateY(2px); }
        }
        @keyframes st-shake {
          18%, 56% { transform: translateX(-9px); }
          37%, 75% { transform: translateX(9px); }
        }
        @keyframes st-return {
          from { transform: none; }
          25% { transform: translateY(-10px); }
          to { transform: translate(var(--dx), var(--dy)) scale(.88); opacity: .15; }
        }
        @keyframes st-hop {
          35% { transform: translateY(-16px); }
          65% { transform: translateY(0); }
          83% { transform: translateY(-5px); }
        }
        @keyframes st-shine {
          from { transform: scale(.2) rotate(-32deg); opacity: 0; }
          35% { transform: scale(1.18) rotate(9deg); opacity: 1; }
          62% { transform: scale(.94) rotate(-4deg); }
          to { transform: scale(1); opacity: 1; }
        }
      </style>`;

    function gradient(id, top, base) {
      return `<linearGradient id="st-${id}" x2="0" y2="1">
        <stop stop-color="${top}"/><stop offset="1" stop-color="${base}"/>
      </linearGradient>`;
    }

    // 同じ車両を見本・線路・パレットの3か所で使う。窓1つが1単位。
    function carriage(color, index) {
      const n = index + 1, w = n * unit;
      let windows = "";
      for (let i = 0; i < n; i++) {
        windows += `<use href="#st-window" x="${i * unit + unit / 2}" y="-55"/>`;
      }
      return `
        ${gradient(n, color.top, color.base)}
        <g id="st-rod-${n}">
          <rect x="9" y="-31" width="${w - 18}" height="16" rx="6" fill="#364f66"/>
          <use href="#st-wheel" x="17" y="-11"/>
          <use href="#st-wheel" x="${w - 17}" y="-11"/>
          <rect y="-80" width="${w}" height="56" rx="10" fill="${color.edge}"/>
          <rect x="2.5" y="-77.5" width="${w - 5}" height="48.5" rx="8" fill="url(#st-${n})"/>
          <path d="M10 -74 H${w - 10}" stroke="white" stroke-opacity=".62"
                stroke-width="3.5" stroke-linecap="round"/>
          ${windows}
        </g>`;
    }

    const defs = `
      <defs>
        ${gradient("sky", "#bdf1e5", "#effbd9")}
        ${gradient("field", "#def6bd", "#b3e89e")}
        ${gradient("blue", "#48cbff", "#1685d8")}
        ${gradient("glass", "#f1fdff", "#8edfff")}
        ${gradient("key", "#fffffa", "#fff6dc")}
        ${gradient("gold", "#fff67d", "#ffbd15")}
        <g id="st-wheel">
          <circle r="11" fill="#263e55"/>
          <circle r="7.6" fill="#638298"/>
          <circle r="3.6" fill="#e6f6fa"/>
        </g>
        <g id="st-window">
          <rect x="-16" y="-13" width="32" height="26" rx="7" fill="#38556b" opacity=".6"/>
          <rect x="-13.5" y="-10.5" width="27" height="21" rx="5" fill="url(#st-glass)"/>
          <path d="M-13 2 -1 -10 H6 L-12 8Z" fill="white" opacity=".72"/>
        </g>
        ${colors.map(carriage).join("")}
        <g id="st-engine" transform="translate(-7 0) scale(.88)" stroke-linejoin="round">
          <g fill="#fff" opacity=".88">
            <circle cx="60" cy="-114" r="7"/>
            <circle cx="74" cy="-133" r="11"/>
            <circle cx="91" cy="-146" r="14"/>
          </g>
          <path d="M138 -24 H185" stroke="#41586a" stroke-width="9"/>
          <g stroke="#20567c" stroke-width="3">
            <path d="M54 -61 49 -93 H70 L66 -61" fill="#357099"/>
            <rect x="43" y="-98" width="33" height="12" rx="5" fill="#285d86"/>
            <rect x="81" y="-80" width="18" height="29" rx="9" fill="#ffc131" stroke="#d68626"/>
            <rect x="37" y="-69" width="95" height="47" rx="18" fill="url(#st-blue)"/>
            <rect x="104" y="-96" width="57" height="73" rx="6" fill="url(#st-blue)"/>
            <rect x="97" y="-104" width="71" height="14" rx="6" fill="#2069ae"/>
            <rect x="116" y="-80" width="33" height="30" rx="7" fill="url(#st-glass)"/>
          </g>
          <path d="M120 -65 131 -77 H141 L120 -56Z" fill="white" opacity=".75"/>
          <path d="M58 -62 H96 M104 -99 H160" stroke="#a0ebff" stroke-width="4" stroke-linecap="round"/>
          <rect x="34" y="-66" width="14" height="40" rx="7" fill="#27547b"/>
          <circle cx="33" cy="-48" r="10" fill="#ffbb20" stroke="#a46527" stroke-width="2"/>
          <circle cx="31" cy="-50" r="5.5" fill="#fff691"/>
          <rect x="30" y="-36" width="139" height="14" rx="6" fill="#ffbe27" stroke="#b46922" stroke-width="2.5"/>
          <path d="M34 -24 18 -7 Q17 -4 21 -4 H46 L50 -24Z" fill="#ec5141" stroke="#a43d35" stroke-width="2.5"/>
          <use href="#st-wheel" transform="translate(59 -14) scale(1.28)"/>
          <use href="#st-wheel" transform="translate(91 -14) scale(1.28)"/>
          <circle cx="135" cy="-22" r="22" fill="#233c53"/>
          <circle cx="135" cy="-22" r="17.5" fill="#3aa4e2" stroke="#c1edff" stroke-width="2.5"/>
          <path d="M119 -22 H151 M135 -38 V-6 M124 -33 146 -11 M124 -11 146 -33" stroke="#1f6bac" stroke-width="4"/>
          <circle cx="135" cy="-22" r="7" fill="#ffcf39" stroke="#244861" stroke-width="3"/>
        </g>
        <g id="st-star-art" stroke-linejoin="round">
          <circle r="34" fill="#fff9b5" opacity=".7"/>
          <path d="M0 -28 8 -10 28 -8 13 6 17 26 0 16 -17 26 -13 6 -28 -8 -8 -10Z"
                fill="url(#st-gold)" stroke="#f28b18" stroke-width="4"/>
          <path d="M-14 -5 -5 -6 0 -16" fill="none" stroke="#fffde3" stroke-width="4" stroke-linecap="round"/>
          <path d="M-39 -17 -45 -20 M39 -17 45 -20 M0 -39 V-46 M-35 17 -42 21 M35 17 42 21"
                stroke="#fffbd1" stroke-width="6" stroke-linecap="round"/>
        </g>
      </defs>`;

    const meadow = `
      <rect x="-500" y="-500" width="2000" height="1800" fill="#bdf1e5"/>
      <rect x="-500" width="2000" height="180" fill="url(#st-sky)"/>
      <defs>
        <path id="st-cloud" d="M0 0 A21 21 0 0 1 27 -24 A31 31 0 0 1 85 -18 A20 20 0 0 1 111 0 Q110 6 95 6 H14 Q0 6 0 0"/>
        <g id="st-tree">
          <rect x="-5" y="-43" width="10" height="48" rx="5" fill="#a79156"/>
          <path d="M-25 -46 Q-20 -84 0 -84 Q20 -84 25 -46 C35 -3 -35 -3 -25 -46" fill="#60bd80"/>
          <path d="M-16 -48 Q-14 -63 -6 -70" fill="none" stroke="#94df91" stroke-width="7" stroke-linecap="round"/>
        </g>
        <g id="st-grass" fill="none" stroke="#87cb76" stroke-width="5" stroke-linecap="round">
          <path d="M-9 -2 -14 -8 M0 -3 2 -13 M9 -2 15 -7"/>
        </g>
        <g id="st-daisy" fill="white">
          <circle cx="-6" r="5"/><circle cx="6" r="5"/>
          <circle cy="-6" r="5"/><circle cy="6" r="5"/><circle r="4.5" fill="#ffbf26"/>
        </g>
      </defs>
      <g fill="#fff" opacity=".86">
        <use href="#st-cloud" transform="translate(236 49) scale(.86)"/>
        <use href="#st-cloud" transform="translate(559 71) scale(.55)"/>
        <use href="#st-cloud" transform="translate(769 55)"/>
      </g>
      <path d="M-500 142 Q0 25 180 87 T533 91 Q643 53 769 98 Q899 29 1080 88 L1500 80 V180 H-500Z" fill="#9adba3"/>
      <path d="M-500 155 Q-10 48 291 118 Q426 48 668 114 Q799 79 1000 128 L1500 120 V190 H-500Z" fill="#bce993"/>
      <use href="#st-tree" transform="translate(28 126) scale(.78)"/>
      <use href="#st-tree" transform="translate(906 139) scale(.76)"/>
      <use href="#st-tree" transform="translate(952 143) scale(1.13)"/>
      <path d="M-500 130 Q-10 85 246 137 Q430 170 697 124 Q872 101 1050 153 H1500 V1200 H-500Z" fill="url(#st-field)"/>
      <use href="#st-grass" x="57" y="263"/>
      <use href="#st-grass" x="481" y="295"/>
      <use href="#st-grass" x="882" y="274"/>
      <use href="#st-daisy" x="920" y="298"/>
      <use href="#st-daisy" transform="translate(948 279) scale(.7)"/>
      <use href="#st-daisy" x="120" y="501"/>
      <use href="#st-grass" x="149" y="509"/>
      <use href="#st-grass" x="819" y="507"/>
      <use href="#st-grass" x="372" y="694"/>`;

    function track(y) {
      let ties = "", dots = "";
      // 最長の見本の直前（9）に4を足しても、最後の目盛りまで画面に収める。
      for (let i = -4; i <= 14; i++) {
        const x = start + unit * i;
        ties += `<rect x="${x - 13}" y="-3" width="26" height="36" rx="5"
                       fill="#c58a55" stroke="#a46b41" stroke-width="2"/>`;
        if (i < 0 || i > 13) continue;
        const end = i === 0 || i === target;
        dots += `<circle cx="${x}" cy="12" r="${end ? 9 : 5.5}"
                         fill="${end ? "#ffcf32" : "#f5ffff"}" stroke="${end ? "#fffde0" : "#3c5665"}" stroke-width="2.5"/>`;
      }
      return `<g transform="translate(0 ${y})">
        <rect x="-500" y="8" width="2000" height="30" rx="15" fill="#639a56" opacity=".19"/>
        ${ties}
        <rect x="-500" width="2000" height="24" fill="#456373"/>
        <rect x="-500" y="3" width="2000" height="17" fill="#748f9a"/>
        <rect x="-500" y="3" width="2000" height="3" fill="#bbced4"/>
        ${dots}
      </g>`;
    }

    function guides(end) {
      return `<rect x="${start}" y="${lower - 80}" width="${end - start}" height="56" rx="10"
               fill="#ffffec" fill-opacity=".62" stroke="#85c789" stroke-width="3" stroke-dasharray="8 7"/>
        <path class="st-guide" d="M${start} ${upper + 20} V${lower} M${end} ${upper + 20} V${lower}"
              stroke="#409d77" stroke-width="4" stroke-linecap="round" stroke-dasharray="6 10"/>`;
    }

    function stars(end) {
      return [upper, lower].map(y => [start, end].map(x =>
        `<g transform="translate(${x} ${y + 12})">
           <use class="st-star" href="#st-star-art"/>
         </g>`).join("")).join("");
    }

    // 各ボタンの左右に同じ余白を残し、長さ1でも押しやすくする。
    const slots = [];
    let left = 56;
    const palette = colors.map((color, index) => {
      const n = index + 1, width = unit * n + 50;
      slots[n] = left + 25;
      const button = `
        <g class="st-button" role="button" tabindex="0" aria-label="${color.name} ${n}"
           data-add="${n}" transform="translate(${left} ${paletteY})">
          <rect y="13" width="${width}" height="120" rx="26" fill="#68a668" opacity=".28"/>
          <rect y="8" width="${width}" height="120" rx="25" fill="#d99c47"/>
          <g class="st-face">
            <rect class="st-hit" width="${width}" height="120" rx="25" fill="url(#st-key)" stroke="#edbc63" stroke-width="3"/>
            <use href="#st-rod-${n}" x="25" y="${slotY}"/>
          </g>
        </g>`;
      left += width + 16;
      return button;
    }).join("");

    function record(correct) {
      if (answered) return;
      answered = true;
      ctx.firstAnswer(correct);
    }

    function removeFrom(index) {
      for (const car of cars.splice(index)) car.node.remove();
    }

    function add(n) {
      const length = cars.reduce((sum, car) => sum + car.n, 0);
      const x = start + length * unit;
      const node = document.createElementNS(stage.namespaceURI, "g");
      node.setAttribute("transform", `translate(${x} ${lower})`);
      node.setAttribute("class", "st-button");
      node.setAttribute("tabindex", "0");
      node.setAttribute("role", "button");
      node.setAttribute("aria-label", `${colors[n - 1].name} ${n} から もどす`);
      node.dataset.remove = cars.length;
      node.innerHTML = `<use class="st-car" href="#st-rod-${n}"/>
        <rect class="st-hit" y="-88" width="${n * unit}" height="88" rx="6" fill="transparent"/>`;
      train.appendChild(node);
      cars.push({ n, node });

      if (length + n < target) return;
      locked = true;
      const correct = length + n === target;
      record(correct);
      if (correct) {
        stage.querySelector(".st-board").classList.add("st-win");
        timer = setTimeout(() => ctx.roundDone(), 900);
      } else {
        node.style.setProperty("--dx", `${slots[n] - x}px`);
        node.style.setProperty("--dy", `${paletteY + slotY - lower}px`);
        train.classList.add("st-miss");
        timer = setTimeout(() => {
          removeFrom(cars.length - 1);
          train.classList.remove("st-miss");
          locked = false;
        }, 650);
      }
    }

    function activate(event) {
      const button = event.target.closest(".st-button");
      if (!button || locked) return;
      if (event.type === "keydown") {
        if (event.key !== "Enter" && event.key !== " ") return;
        event.preventDefault();
        if (event.repeat) return;
      }
      if (button.hasAttribute("data-add")) add(Number(button.dataset.add));
      else removeFrom(Number(button.dataset.remove));
    }

    function startRound(roundIndex) {
      clearTimeout(timer);
      cars = [];
      answered = locked = false;
      let x = start;
      const model = generate(roundIndex).map(n => {
        const rod = `<use href="#st-rod-${n}" x="${x}" y="${upper}"/>`;
        x += n * unit;
        return rod;
      }).join("");
      stage.innerHTML = `${styles}${defs}
        <g class="st-board">
          ${meadow}
          ${guides(x)}
          ${track(upper)}${track(lower)}
          <g class="st-train st-model"><use href="#st-engine" y="${upper}"/>${model}</g>
          ${palette}
          <g class="st-train st-player"><use href="#st-engine" y="${lower}"/></g>
          <g pointer-events="none">${stars(x)}</g>
        </g>`;
      train = stage.querySelector(".st-player");
    }

    function destroy() {
      clearTimeout(timer);
      stage.removeEventListener("click", activate);
      stage.removeEventListener("keydown", activate);
      stage.replaceChildren();
    }

    stage.addEventListener("click", activate);
    stage.addEventListener("keydown", activate);
    return { startRound, destroy };
  }
};
