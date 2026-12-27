window.SansuModules = window.SansuModules || {};
window.SansuModules["mystery_box"] = {
  id: "mystery_box",
  title: "ふしぎな はこ",
  room: "ronri",
  mock: { level: 2, step: 3 },
  difficulty: {
    steps: [
      { step: 1, desc: "入れる物は1〜3個・例は3組・選択肢2つ" },
      { step: 2, desc: "入れる物は1〜5個・例は3組・選択肢3つ" },
      { step: 3, desc: "入れる物は1〜5個・例は2組・選択肢3つ（変化量の近い紛らわしい選択肢）" },
      { step: 4, desc: "入れる物は1〜8個・例は2組・選択肢4つ" },
      { step: 5, desc: "入れる物は1〜10個・例は1組・選択肢4つ・連続3回予測" }
    ],
    levels: [
      { level: 1, desc: "個数が1つ増える" },
      { level: 2, desc: "2つ増える" },
      { level: 3, desc: "減って出る" },
      { level: 4, desc: "個数は同じで色が変わる" },
      { level: 5, desc: "形が変わる" },
      { level: 6, desc: "増減の量が大きくなる（+3・−2）" },
      { level: 7, desc: "2倍になって出る" },
      { level: 8, desc: "色と個数が同時に変わる" },
      { level: 9, desc: "逆向き（出てきた物から入れた物を当てる）" },
      { level: 10, desc: "箱が2つ直列につながる複合" }
    ]
  },

  mount: function (stage, ctx) {
    "use strict";
    const timers = [];
    const background = stage.style.background;
    stage.style.background = "linear-gradient(#b7eaff, #def7ff)";
    const rules = [
      { input: "apple", output: "apple", delta: 2 },
      { input: "star", output: "star", delta: -1 },
      { input: "blue", output: "pink", delta: 0 }
    ];

    function shuffle(items) {
      for (let i = items.length - 1; i > 0; i--) {
        const j = ctx.rand(i + 1);
        [items[i], items[j]] = [items[j], items[i]];
      }
      return items;
    }

    function generate(index) {
      const rule = rules[index];
      // 例と本問で、同じ入力が重ならないようにする。
      const counts = shuffle(rule.delta < 0 ? [3, 4, 5] : [2, 3, 4]);
      const answer = { kind: rule.output, count: counts[2] + rule.delta };
      const choices = rule.delta === 0
        ? [answer, { kind: rule.input, count: answer.count },
           { kind: rule.output, count: answer.count + ctx.pick([-1, 1]) }]
        : [answer, { kind: rule.output, count: answer.count - 1 },
           { kind: rule.output, count: answer.count + 1 }];
      return { rule, counts, answer, choices: shuffle(choices) };
    }

    // すべての絵はステージ内の SVG で共用する。
    function gradient(name, top, bottom) {
      return `<linearGradient id="mb-${name}" x2="0" y2="1">
        <stop stop-color="${top}"/><stop offset="1" stop-color="${bottom}"/>
      </linearGradient>`;
    }

    function ball(kind, edge) {
      return `<g id="mb-${kind}">
        <circle r="28" fill="url(#mb-${kind}-paint)" stroke="${edge}" stroke-width="2.5"/>
        <path d="M-27 3 Q-7 13 16 -22 Q21 -19 24 -13 Q3 18 -23 15Z" fill="#fff" opacity=".9"/>
        <path d="M-18 -10 Q-15 -17 -7 -19" stroke="white" stroke-width="5" stroke-linecap="round" fill="none" opacity=".84"/>
        <path d="M-11 23 Q15 26 25 -5 Q26 12 11 22 Q0 27 -11 23" fill="${edge}" opacity=".45"/>
      </g>`;
    }

    const artwork = `
      <defs>
        ${gradient("red", "#ff6460", "#ed244b")}
        ${gradient("yellow", "#ffed68", "#ffbd17")}
        ${gradient("blue-paint", "#51cfff", "#275ce8")}
        ${gradient("pink-paint", "#ff97d7", "#f32d86")}
        ${gradient("purple", "#b28aff", "#8156e6")}
        ${gradient("lid-paint", "#ccabff", "#9464ee")}
        ${gradient("gold", "#fff294", "#ffb739")}
        ${gradient("light", "#fffce5", "#ffdf56")}
        <g id="mb-apple" stroke-linejoin="round" stroke-linecap="round">
          <path d="M0 -17 C-25 -29 -34 -4 -24 16 Q-16 33 0 27 Q16 33 24 16 C34 -4 25 -29 0 -17Z"
                fill="url(#mb-red)" stroke="#c72d46" stroke-width="2.5"/>
          <path d="M-19 18 Q6 32 25 4 C22 22 13 30 0 25 Q-11 29 -19 18" fill="#ce1e41" opacity=".55"/>
          <path d="M-7 -15 Q0 -10 7 -15" fill="none" stroke="#c72d46" stroke-width="3"/>
          <path d="M0 -15 Q0 -24 -5 -29" fill="none" stroke="#85472f" stroke-width="4.5"/>
          <path d="M0 -21 Q3 -34 19 -29 Q14 -17 0 -21Z" fill="#72ce4c" stroke="#34894b" stroke-width="2"/>
          <path d="M-19 0 Q-19 -7 -13 -10" fill="none" stroke="#ffdfce" stroke-width="5"/>
        </g>
        <g id="mb-star" stroke-linejoin="round">
          <path d="M-4 -26 Q0 -33 4 -26 L11 -12 26 -10 Q34 -9 28 -2 L17 9 20 24 Q21 31 14 28 L0 21 -14 28 Q-21 31 -20 24 L-17 9 -28 -2 Q-34 -9 -26 -10 L-11 -12Z"
                fill="url(#mb-yellow)" stroke="#e39118" stroke-width="2.6"/>
          <path d="M-18 6 -15 8 -17 24 0 15 17 24 15 8 28 -5 16 9 18 26 0 18 -18 26Z" fill="#ffa21e"/>
          <path d="M-17 -5 -8 -7 -2 -19" stroke="#fffbd0" stroke-width="4.5" fill="none" stroke-linecap="round"/>
        </g>
        ${ball("blue", "#2457be")}
        ${ball("pink", "#cb286d")}
        <path id="mb-spark" d="M0 -21 Q3 -3 16 0 Q3 3 0 21 Q-3 3 -16 0 Q-3 -3 0 -21Z"/>
        <path id="mb-arrow" d="M-19 0 H16 M4 -13 18 0 4 13" fill="none" stroke="currentColor" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/>
      </defs>
      <style>
        .mb-motion, .mb-choice { transform-box: fill-box; transform-origin: center; }
        .mb-choice { cursor: pointer; outline: none; touch-action: manipulation; }
        .mb-choice:focus-visible .mb-frame { stroke: #1967ad; stroke-width: 6; }
        .mb-choice:active { transform: translateY(4px) scale(.97); }
        .mb-choice[aria-disabled="true"] { pointer-events: none; }
      </style>
      <g fill="white" opacity=".62">
        <path d="M-300 720 V450 Q-38 356 64 448 Q125 407 187 482 Q281 454 330 542 Q462 498 540 588 Q663 490 769 521 Q827 432 907 458 Q974 366 1300 429 V720Z"/>
        <use href="#mb-spark" x="351" y="51"/><use href="#mb-spark" x="616" y="449"/>
        <circle cx="657" cy="65" r="6"/><circle cx="305" cy="290" r="5"/>
        <circle cx="693" cy="158" r="6"/><circle cx="387" cy="442" r="5"/>
      </g>
      <g fill="#ffca3e">
        <use href="#mb-spark" transform="translate(622 42) scale(.82)"/>
        <use href="#mb-spark" transform="translate(309 163) scale(.9)"/>
        <use href="#mb-spark" transform="translate(691 315) scale(.8)"/>
      </g>`;

    const chest = `
      <g transform="translate(500 0)" stroke-linejoin="round">
        <ellipse cy="413" rx="153" ry="20" fill="#4aa5de" opacity=".23"/>
        <g class="mb-motion" id="mb-box" stroke="#54369e" stroke-width="5">
          <rect x="-147" y="110" width="294" height="145" rx="22" fill="url(#mb-light)"/>
          <rect x="-148" y="181" width="296" height="224" rx="30" fill="#6941c4"/>
          <rect x="-148" y="175" width="296" height="215" rx="28" fill="url(#mb-purple)"/>
          <rect x="-133" y="199" width="266" height="171" rx="16" fill="#7140cd" stroke="#c19cff" stroke-width="4"/>
          <rect x="-128" y="205" width="256" height="159" rx="13" fill="url(#mb-purple)" stroke="none"/>
          <g id="mb-strap" stroke="#935234" stroke-width="3.5">
            <rect x="84" y="184" width="35" height="219" rx="8" fill="url(#mb-gold)"/>
            <rect x="89" y="200" width="7" height="178" rx="3" fill="#fff4aa" stroke="none"/>
            <circle cx="102" cy="229" r="6" fill="#e99825"/>
            <circle cx="102" cy="363" r="6" fill="#e99825"/>
          </g>
          <use href="#mb-strap" transform="scale(-1 1)"/>
          <path fill="#5735a0" stroke="none" opacity=".4" d="M-146 188 H146 V208 H-146Z"/>
          <g stroke="none" fill="#dfc5ff">
            <use href="#mb-spark" x="-49" y="308"/>
            <use href="#mb-spark" transform="translate(54 325) scale(.72)"/>
            <circle cx="-23" cy="339" r="5"/><circle cx="65" cy="293" r="4"/>
          </g>
          <g class="mb-motion" id="mb-lid">
            <path fill="url(#mb-lid-paint)" d="M-153 173 V143 Q-153 75 -87 75 H87 Q153 75 153 143 V173Z"/>
            <path d="M-134 129 Q-126 89 -83 89 H77" fill="none" stroke="#e3ceff" stroke-width="10" stroke-linecap="round"/>
            <g id="mb-buckle" stroke="#935234" stroke-width="3.5">
              <path fill="url(#mb-gold)" d="M54 75 Q85 85 85 145 V167 H120 V145 Q120 89 83 75Z"/>
              <path d="M83 88 Q101 99 102 131" fill="none" stroke="#fffbc1" stroke-width="7" stroke-linecap="round"/>
            </g>
            <use href="#mb-buckle" transform="scale(-1 1)"/>
            <rect x="-160" y="149" width="320" height="46" rx="15" fill="#ec952c"/>
            <rect x="-160" y="149" width="320" height="36" rx="14" fill="url(#mb-gold)" stroke-width="4"/>
            <path d="M-143 158 H137" fill="none" stroke="#fff9b7" stroke-width="6" stroke-linecap="round"/>
            <circle cx="-102" cy="168" r="6" fill="#e99825" stroke="#935234" stroke-width="3"/>
            <circle cx="102" cy="168" r="6" fill="#e99825" stroke="#935234" stroke-width="3"/>
            <circle cy="211" r="58" fill="#5736a2" opacity=".35" stroke="none"/>
            <circle cy="203" r="57" fill="#f19e29"/>
            <circle cy="197" r="53" fill="url(#mb-gold)" stroke="#c7791b" stroke-width="3"/>
            <circle cy="197" r="44" fill="none" stroke="#fff6a6" stroke-width="5"/>
            <path d="M-8 200 A17 17 0 1 1 8 200 L14 223 H-14Z" fill="#513081" stroke="#a75a31" stroke-width="3"/>
          </g>
        </g>
      </g>`;

    function items(kind, count, large = false) {
      const across = count <= 3 ? count : Math.ceil(count / 2);
      const enlarge = large && across <= 3;
      const gap = enlarge ? 70 : 66;
      const scale = enlarge ? 1.07 : 1;
      let shapes = "";
      for (let i = 0; i < count; i++) {
        const row = Math.floor(i / across);
        const columns = row ? count - across : across;
        const x = (i % across - (columns - 1) / 2) * gap;
        const y = count <= 3 ? 0 : (row - .5) * gap;
        shapes += `<use href="#mb-${kind}" transform="translate(${x} ${y}) scale(${scale})"/>`;
      }
      return shapes;
    }

    // 動くグループと位置を決めるグループを分け、移動後も例を残す。
    function rowMarkup({ rule, counts }, row) {
      const question = row === 2;
      const y = 88 + 152 * row;
      const count = counts[row];
      const plate = 'x="-120" y="-70" width="240" height="140" rx="26"';
      return `<g transform="translate(0 ${y})" visibility="hidden" color="${question ? "#1589cd" : "#55afd8"}">
        <g transform="translate(140 0)">
          <rect ${plate} fill="white" fill-opacity="${question ? 1 : .75}" stroke="${question ? "#55b9ef" : "white"}" stroke-width="3"/>
          <g class="mb-motion mb-input">${items(rule.input, count)}</g>
        </g>
        <use href="#mb-arrow" x="300"/>
        <use href="#mb-arrow" x="700"/>
        <g transform="translate(860 0)">
          <rect ${plate} class="mb-target" fill="white" fill-opacity="${question ? .45 : .75}" stroke-width="3"
                stroke="${question ? "#42a9dd" : "white"}" stroke-dasharray="${question ? "12 8" : "none"}"/>
          ${question ? `<g id="mb-question" fill="#2193ce">
            <path d="M-23 -19 C-19 -47 26 -45 24 -18 C23 2 0 -5 0 13" stroke="#2193ce" stroke-width="15" fill="none" stroke-linecap="round"/>
            <circle cy="37" r="9"/>
          </g>` : ""}
          <g class="mb-motion mb-output" visibility="hidden">${items(rule.output, count + rule.delta)}</g>
        </g>
      </g>`;
    }

    function choiceMarkup(choice, i) {
      return `<g transform="translate(${180 + i * 320} 591)">
        <g class="mb-choice" role="button" tabindex="0">
          <rect x="-146" y="-79" width="292" height="188" rx="34" fill="#3c93bf" fill-opacity=".2"/>
          <rect class="mb-edge" x="-146" y="-85" width="292" height="186" rx="34" fill="#e99923"/>
          <rect class="mb-frame" x="-146" y="-94" width="292" height="186" rx="34" fill="#ffda53" stroke="#f7b733" stroke-width="3"/>
          <rect x="-137" y="-85" width="274" height="168" rx="26" fill="#fffef9"/>
          ${items(choice.kind, choice.count, true)}
        </g>
      </g>`;
    }


    function later(ms, callback) {
      timers.push(setTimeout(callback, ms));
    }

    function move(node, transforms, duration, easing = "ease-in-out") {
      node.animate(transforms.map(transform => ({ transform })), { duration, easing });
    }

    function sendIn(row, index) {
      const input = row.querySelector(".mb-input");
      const lane = (1 - index) * 86;
      move(input, [
        "none", `translate(165px, ${lane * .45}px) scale(.87)`,
        `translate(360px, ${lane}px) scale(.48)`
      ], 500, "ease-in");
      later(500, () => {
        move(input, ["scale(.75)", "scale(1.04)", "none"], 280);
        move(stage.querySelector("#mb-box"), [
          "none", "rotate(-4deg)", "rotate(4deg)", "rotate(-2deg)", "none"
        ], 300);
      });
    }

    function showExample(row, index) {
      row.setAttribute("visibility", "visible");
      later(270, () => sendIn(row, index));
      later(1070, () => {
        const output = row.querySelector(".mb-output");
        output.setAttribute("visibility", "visible");
        move(output, [
          `translate(-360px, ${(1 - index) * 86}px) scale(.48)`,
          "translate(-175px, 0) scale(.82)", "translate(6px, 0) scale(1.04)", "none"
        ], 530, "ease-out");
      });
    }

    function reveal(row) {
      sendIn(row, 2);
      later(800, () => {
        const open = "translateY(-84px) rotate(-5deg) scale(1, .7)";
        move(stage.querySelector("#mb-lid"), ["none", open, open, open, "none"], 1120);
      });
      later(1060, () => {
        // 上の例を隠さないよう、箱の手前を下りてから右の枠へ移動する。
        stage.appendChild(row);
        row.querySelector("#mb-question").remove();
        const output = row.querySelector(".mb-output");
        output.setAttribute("visibility", "visible");
        move(output, [
          "translate(-360px, -230px) scale(.05)", "translate(-334px, -224px) scale(.64)",
          "translate(-290px, -130px) scale(.81)", "translate(-235px, -18px) scale(.89)",
          "translate(-125px, 0) scale(.96)", "translate(0, 5px) scale(1.05)", "none"
        ], 760, "ease-out");
      });
      later(1640, () => {
        const target = row.querySelector(".mb-target");
        target.setAttribute("fill-opacity", "1");
        target.setAttribute("stroke", "#20bd91");
        target.removeAttribute("stroke-dasharray");
      });
      later(2350, () => ctx.roundDone());
    }

    function ask(row, puzzle) {
      row.setAttribute("visibility", "visible");
      move(row.querySelector(".mb-input"), ["scale(.3)", "scale(1.06)", "none"], 300);
      const tray = stage.querySelector("#mb-tray");
      tray.innerHTML = puzzle.choices.map(choiceMarkup).join("");
      const buttons = tray.querySelectorAll(".mb-choice");
      let first = true;
      let solved = false;

      function disable(button) {
        button.setAttribute("aria-disabled", "true");
        button.setAttribute("tabindex", "-1");
      }

      buttons.forEach((button, i) => {
        move(button, ["translateY(35px) scale(.75)", "scale(1.025)", "none"], 290);
        function choose() {
          if (solved || button.hasAttribute("aria-disabled")) return;
          const correct = puzzle.choices[i] === puzzle.answer;
          if (first) {
            first = false;
            ctx.firstAnswer(correct);
          }
          if (!correct) {
            disable(button);
            move(button, [0, -10, 10, -8, 8, 0].map(x => `translateX(${x}px)`), 340);
            later(340, () => button.setAttribute("opacity", ".36"));
            return;
          }

          solved = true;
          buttons.forEach(disable);
          const frame = button.querySelector(".mb-frame");
          frame.setAttribute("fill", "#59e4b1");
          frame.setAttribute("stroke", "#20bd91");
          button.querySelector(".mb-edge").setAttribute("fill", "#17a985");
          move(button, ["none", "scale(.95)", "scale(1.055)", "none"], 410);
          reveal(row);
        }

        button.addEventListener("click", choose);
        button.addEventListener("keydown", event => {
          if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            choose();
          }
        });
      });
    }

    function clearRound() {
      timers.forEach(clearTimeout);
      timers.length = 0;
      stage.replaceChildren();
    }

    return {
      startRound(index) {
        clearRound();
        const puzzle = generate(index);
        stage.innerHTML = artwork + `<g id="mb-rows">
          ${puzzle.counts.map((_, i) => rowMarkup(puzzle, i)).join("")}
        </g>` + chest + '<g id="mb-tray"></g>';
        const [first, second, question] = stage.querySelector("#mb-rows").children;
        showExample(first, 0);
        later(2000, () => showExample(second, 1));
        later(3600, () => ask(question, puzzle));
      },
      destroy() {
        clearRound();
        stage.style.background = background;
      }
    };
  }
};
