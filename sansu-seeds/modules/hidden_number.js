window.SansuModules = window.SansuModules || {};
window.SansuModules["hidden_number"] = {
  id: "hidden_number",
  title: "かくれた かずを もどす",
  room: "kazu",
  mock: { level: 3, step: 3 },
  difficulty: {
    steps: [
      { step: 1, desc: "最初は3〜5個・出入り1回・変化は1個・選択肢3つ" },
      { step: 2, desc: "最初は4〜6個・出入り2回・変化は1個・選択肢3つ" },
      { step: 3, desc: "最初は5〜7個・出入り2回・変化は1〜2個・選択肢3つ（±1の近い選択肢）" },
      { step: 4, desc: "最初は6〜10個・出入り3〜4回・変化は1〜3個・選択肢4つ" },
      { step: 5, desc: "最初は8〜12個・出入り5回・変化は1〜3個・選択肢4つ・見せ直しなし" }
    ],
    levels: [
      { level: 1, desc: "入るだけ（+1ずつ）" },
      { level: 2, desc: "一度に2つ入る" },
      { level: 3, desc: "出る（減る）が混ざる" },
      { level: 4, desc: "出入り2回分をまとめて答える" },
      { level: 5, desc: "一部だけ見えていて残りは隠れている" },
      { level: 6, desc: "途中の見せ直しなしで最後まで追う" },
      { level: 7, desc: "2種類の物が別々に出入りする" },
      { level: 8, desc: "逆算（最後の数から最初の数を当てる）" },
      { level: 9, desc: "あといくつ入れると○個になるか" },
      { level: 10, desc: "出入り3回以上＋2種類の複合" }
    ]
  },

  mount: function (stage, ctx) {
    "use strict";
    let timer, frame;

    function generate(index) {
      // ハーネスの各ラウンドの初回乱数が近いため、5〜7の割り当てを順にずらす。
      const start = 5 + (ctx.rand(3) + index) % 3;
      // 途中で最も減る場合も、最初の5個から2個出て3個残る。
      const moves = [[2, -1], [-2, 1], [1, 2]][index];
      const answer = start + moves[0] + moves[1];
      const choices = [answer - 1, answer, answer + 1];
      for (let i = choices.length - 1; i > 0; i--) {
        const j = ctx.rand(i + 1);
        [choices[i], choices[j]] = [choices[j], choices[i]];
      }
      return { start, moves, answer, choices };
    }

    const pause = ms => new Promise(resolve => { timer = setTimeout(resolve, ms); });
    const ease = t => t * t * (3 - 2 * t);
    const clamp = t => Math.max(0, Math.min(1, t));

    // 演出を順に再生し、ラウンドを離れたら待機中の処理も止める。
    function animate(ms, draw) {
      return new Promise(resolve => {
        const begin = performance.now();
        function tick(now) {
          const t = clamp((now - begin) / ms);
          draw(t);
          if (t < 1) frame = requestAnimationFrame(tick);
          else resolve();
        }
        tick(begin);
      });
    }

    function destroy() {
      clearTimeout(timer);
      cancelAnimationFrame(frame);
      stage.replaceChildren();
    }

    const art = `
      <style>
        .hn-card, .hn-card > g, .hn-tray, .hn-spark {
          transform-box: fill-box; transform-origin: center;
        }
        .hn-card { cursor: pointer; outline: none; }
        .hn-card:focus-visible .hn-face { stroke: #2889c0; }
        .hn-card:active > g { transform: translateY(5px) scale(.97); }
        .hn-card[aria-disabled="true"] { pointer-events: none; }
        .hn-miss { animation: hn-shake .36s both; }
        .hn-win { animation: hn-bounce .52s both; }
        .hn-win .hn-face { stroke: #21b57e; fill: #eefff3; }
        .hn-win .hn-base { fill: #15976f; }
        .hn-tray { animation: hn-appear .26s both; }
        .hn-spark { animation: hn-twinkle .8s ease-in-out infinite alternate; }
        @keyframes hn-appear { from { opacity: 0; transform: translateY(12px); } }
        @keyframes hn-shake {
          20%, 60% { transform: translateX(-9px) rotate(-1deg); }
          40%, 80% { transform: translateX(9px) rotate(1deg); }
          to { opacity: .42; transform: none; }
        }
        @keyframes hn-bounce {
          25% { transform: scale(.95); }
          60% { transform: translateY(-12px) scale(1.035); }
          85% { transform: translateY(2px); }
        }
        @keyframes hn-twinkle { from { transform: scale(.5); } to { transform: scale(1.15); } }
      </style>
      <defs>
        <linearGradient id="hn-wall" x2="0" y2="1">
          <stop stop-color="#ffeb9e"/><stop offset="1" stop-color="#fff8d8"/>
        </linearGradient>
        <linearGradient id="hn-floor" x2="0" y2="1">
          <stop stop-color="#ffdc83"/><stop offset="1" stop-color="#fff3c1"/>
        </linearGradient>
        <linearGradient id="hn-box" x2="0" y2="1">
          <stop stop-color="#109bb3"/><stop offset=".24" stop-color="#35d6d1"/>
          <stop offset="1" stop-color="#19aec3"/>
        </linearGradient>
        <linearGradient id="hn-lid" x2="0" y2="1">
          <stop stop-color="#a6fff1"/><stop offset=".44" stop-color="#55e4d5"/>
          <stop offset=".5" stop-color="#38d6cf"/><stop offset="1" stop-color="#17aec2"/>
        </linearGradient>
        <linearGradient id="hn-gold" x2="0" y2="1">
          <stop stop-color="#fff893"/><stop offset=".5" stop-color="#ffda43"/>
          <stop offset="1" stop-color="#ffb126"/>
        </linearGradient>
        <g id="hn-ball">
          <circle r="27" fill="url(#hn-color)" stroke="var(--hn-edge)" stroke-width="2"/>
          <path d="M-23 8 Q-10 29 15 17 Q-7 36 -23 8" fill="#fff" opacity=".23"/>
          <path d="M-17 -9 Q-14 -16 -6 -18" fill="none" stroke="white"
                stroke-width="6" stroke-linecap="round" opacity=".9"/>
          <circle cx="2" cy="-19" r="2.5" fill="white" opacity=".74"/>
        </g>
        <path id="hn-glint" d="M0 -24 Q3 -3 19 0 Q3 3 0 24 Q-3 3 -19 0 Q-3 -3 0 -24Z"/>
        <path id="hn-star" d="M-10 -53 Q0 -72 10 -53 L24 -29 51 -24 Q73 -21 58 -5
          L38 15 42 43 Q45 64 25 54 L0 41 -25 54 Q-45 64 -42 43 L-38 15 -58 -5
          Q-73 -21 -51 -24 L-24 -29Z"/>
      </defs>
      <rect x="-1000" y="-360" width="3000" height="1080" fill="#ffeb9e"/>
      <rect x="-1000" width="3000" height="370" fill="url(#hn-wall)"/>
      <path d="M-1000 335 H0 Q500 293 1000 335 H2000 V1080 H-1000Z"
            fill="url(#hn-floor)" stroke="#fffdf0" stroke-width="12"/>
      <g fill="#fffdf0">
        <use href="#hn-glint" transform="translate(76 97) scale(1.15)"/>
        <use href="#hn-glint" transform="translate(936 180) scale(.82)"/>
        <use href="#hn-glint" transform="translate(733 65) scale(.72)"/>
      </g>
      <g fill="#ffc958">
        <use href="#hn-glint" transform="translate(231 62) scale(.7)"/>
        <use href="#hn-glint" transform="translate(888 83)"/>
        <use href="#hn-glint" transform="translate(58 216) scale(.65)"/>
      </g>
      <ellipse cx="500" cy="397" rx="265" ry="31" fill="#c18127" opacity=".19"/>
      <g id="hn-trays"></g>
      <g id="hn-open">
        <rect x="296" y="-147" width="408" height="165" rx="33"
              fill="url(#hn-lid)" stroke="#117c97" stroke-width="6"/>
        <rect x="314" y="-129" width="372" height="144" rx="22"
              fill="#119eb2" stroke="#108197" stroke-width="5"/>
        <path d="M319 -70 V-105 Q319 -124 339 -124 H661 Q681 -124 681 -105 V-70"
              stroke="#0e90a5" stroke-width="8" fill="none"/>
      </g>
      <path d="M301 236 L313 189 Q317 170 338 170 H662 Q683 170 687 189 L699 236Z"
            fill="#137e95" stroke="#126e88" stroke-width="6"/>
      <path d="M318 230 L330 189 H670 L682 230Z" fill="#105575"/>
      <g id="hn-inside"></g>
      <g stroke="#137992" stroke-width="6">
        <rect x="331" y="370" width="62" height="36" rx="12" fill="#128ea7"/>
        <rect x="607" y="370" width="62" height="36" rx="12" fill="#128ea7"/>
        <rect x="301" y="215" width="398" height="178" rx="29" fill="url(#hn-box)"/>
      </g>
      <path d="M307 233 Q307 219 328 219 H672 Q693 219 693 233"
            stroke="#89f7df" stroke-width="7" fill="none"/>
      <path d="M313 251 V348 Q313 381 344 381 H656 Q687 381 687 348 V251"
            fill="none" stroke="#058ea9" stroke-width="9" opacity=".5"/>
      <path d="M316 251 V328 M684 251 V328" fill="none" stroke="#82f6e1"
            stroke-linecap="round" stroke-width="7" opacity=".65"/>
      <g fill="url(#hn-gold)" stroke="#da8822" stroke-width="4">
        <path d="M301 338 Q357 338 357 393 H331 Q301 393 301 364Z"/>
        <path d="M699 338 Q643 338 643 393 H669 Q699 393 699 364Z"/>
      </g>
      <g id="hn-closed">
        <path d="M428 0 V-11 Q428 -51 469 -51 H531 Q572 -51 572 -11 V0"
              fill="none" stroke="#14778f" stroke-width="31"/>
        <path d="M428 0 V-11 Q428 -51 469 -51 H531 Q572 -51 572 -11 V0"
              fill="none" stroke="#38cfc9" stroke-width="20"/>
        <path d="M427 -15 Q429 -55 469 -55 H531 Q568 -55 572 -21"
              fill="none" stroke="#8bf4df" stroke-width="5" stroke-linecap="round"/>
        <rect x="303" y="50" width="394" height="37" rx="12" fill="#00698b" opacity=".38"/>
        <path d="M282 38 L301 2 Q309 -14 333 -14 H667 Q691 -14 699 2 L718 38 V58
          Q718 74 702 74 H298 Q282 74 282 58Z" stroke="#137992" stroke-width="6"
          fill="url(#hn-lid)" stroke-linejoin="round"/>
        <path d="M295 30 H705 M318 0 H375" stroke="#c4ffef" stroke-width="7"
              stroke-linecap="round" opacity=".8"/>
        <path d="M303 62 H697" stroke="#139eb1" stroke-width="7" stroke-linecap="round"/>
      </g>
      <g transform="translate(500 302)">
        <use href="#hn-star" y="7" fill="#0a94a9" stroke="#0a94a9" stroke-width="12"/>
        <use href="#hn-star" fill="url(#hn-gold)" stroke="#fff8cf" stroke-width="9"/>
        <use href="#hn-star" fill="none" stroke="#f4a127" stroke-width="3"/>
        <g id="hn-question" visibility="hidden">
          <path d="M-17 -14 C-14 -35 20 -32 17 -12 C15 0 0 -2 0 10"
                stroke="#994b27" stroke-width="11" stroke-linecap="round" fill="none"/>
          <circle cy="26" r="6" fill="#994b27"/>
        </g>
      </g>
      <g id="hn-front"></g>
      <g id="hn-choices"></g>`;

    function ball(x, y, scale = 1) {
      return `<use href="#hn-ball" transform="translate(${x} ${y}) scale(${scale})"/>`;
    }

    function tray(x, incoming) {
      const color = incoming ? "#12ac83" : "#ed7244";
      const arrow = incoming
        ? "M-13 -116 Q-6 -218 100 -198 M69 -235 L100 -198 60 -170"
        : "M100 -198 Q-6 -218 -13 -116 M-43 -154 L-13 -116 24 -147";
      return `<g transform="translate(${x} 350)"><g class="hn-tray">
        <g transform="scale(${x < 500 ? 1 : -1} 1)" fill="none"
           stroke-linecap="round" stroke-linejoin="round">
          <path d="${arrow}" stroke="#fffdf4" stroke-width="32"/>
          <path d="${arrow}" stroke="${color}" stroke-width="19"/>
        </g>
        <ellipse cy="34" rx="104" ry="17" fill="#c18127" opacity=".23"/>
        <path d="M-105 0 Q-99 40 0 40 Q99 40 105 0Z" fill="${color}"/>
        <ellipse rx="105" ry="26" fill="white" stroke="${color}" stroke-width="5"/>
        <ellipse cy="2" rx="89" ry="17" fill="${color}" opacity=".18"/>
      </g></g>`;
    }

    function card(count, index) {
      const rows = Math.ceil(count / 4);
      const columns = Math.ceil(count / rows);
      let group = "";
      for (let i = 0; i < count; i++) {
        const row = Math.floor(i / columns);
        const width = Math.min(columns, count - row * columns);
        group += ball((i % columns - (width - 1) / 2) * 65, (row - (rows - 1) / 2) * 62);
      }
      return `<g transform="translate(${182 + index * 318} 572)">
        <g class="hn-card" role="button" tabindex="0"><g>
          <rect class="hn-base" x="-145" y="-97" width="290" height="213" rx="31" fill="#df912f"/>
          <rect class="hn-face" x="-145" y="-106" width="290" height="212" rx="31"
                fill="#fffef9" stroke="#ffb441" stroke-width="6"/>
          ${group}
        </g></g>
      </g>`;
    }

    async function startRound(roundIndex) {
      destroy();
      const { start, moves, answer, choices } = generate(roundIndex);
      const [light, mid, edge] = [
        ["#ffaaa0", "#ff535d", "#d92c50"],
        ["#ceb2ff", "#9d6af4", "#7141c9"],
        ["#93dfff", "#479bff", "#2560ca"]
      ][roundIndex];
      stage.innerHTML = `<g style="--hn-edge:${edge}">
        <defs><radialGradient id="hn-color" cx=".33" cy=".23" r=".8">
          <stop stop-color="${light}"/><stop offset=".64" stop-color="${mid}"/>
          <stop offset="1" stop-color="${edge}"/>
        </radialGradient></defs>${art}</g>`;
      const part = name => stage.querySelector("#hn-" + name);
      const open = part("open"), closed = part("closed");
      const front = part("front"), inside = part("inside"), trays = part("trays");
      const question = part("question"), cards = part("choices");

      // 後ろの蝶番を軸にして、蓋の表と裏を切り替える。
      function lid(amount) {
        closed.setAttribute("transform", `translate(0 164) scale(1 ${Math.max(0, 1 - amount * 2.5)})`);
        open.setAttribute("transform", `translate(0 175) scale(1 ${Math.max(0, (amount - .4) / .6)})`);
      }

      lid(1);
      front.innerHTML = `<g>
        <ellipse cx="500" cy="550" rx="395" ry="75" fill="#ffd373"/>
        <ellipse cx="500" cy="542" rx="395" ry="75" fill="#fff5cd" stroke="#ffbf51" stroke-width="5"/>
        <ellipse cx="500" cy="542" rx="375" ry="61" fill="none" stroke="#ffcf66"
                 stroke-width="4" stroke-dasharray="10 9"/>
      </g>`;
      const mat = front.firstElementChild;
      const initial = Array.from({ length: start }, (_, i) => i - (start - 1) / 2);
      for (const offset of initial) {
        const x = 500 + offset * 90;
        mat.insertAdjacentHTML("beforeend", `<ellipse cx="${x}" cy="561" rx="36" ry="9" fill="#eeb34a" opacity=".42"/>`);
        front.insertAdjacentHTML("beforeend", ball(x, 523, 1.43));
      }
      const toys = Array.from(front.querySelectorAll("use"));
      const duration = 870 + 55 * (start - 1);
      await pause(1200);
      await animate(duration, t => {
        mat.setAttribute("opacity", 1 - t);
        toys.forEach((toy, i) => {
          const p = clamp((t * duration - i * 55) / 870);
          if (p >= .5 && toy.parentNode === front) inside.append(toy);
          const x = 500 + initial[i] * (90 - 36 * ease(p));
          const y = 523 - 261 * p - 1200 * p * (1 - p);
          toy.setAttribute("transform", `translate(${x} ${y}) scale(${1.43 - .46 * p})`);
        });
      });
      front.replaceChildren();
      inside.replaceChildren();
      await animate(300, t => lid(1 - ease(t)));

      // 左から順に各回の記録を残す。入るときはトレイの絵を残し、出るときは着地させる。
      async function move(delta, index) {
        const incoming = delta > 0;
        const x = index === 0 ? 148 : 852;
        const offsets = Math.abs(delta) === 1 ? [0] : [-36, 36];
        const record = offsets.map(dx => ball(x + dx, 320, 1.16)).join("");
        trays.insertAdjacentHTML("beforeend", tray(x, incoming) + "<g></g>");
        const resting = trays.lastElementChild;
        if (incoming) resting.innerHTML = record;
        await animate(350, t => lid(.68 * ease(t)));
        inside.innerHTML = record;
        const flying = Array.from(inside.children);
        if (incoming) resting.setAttribute("opacity", ".45");
        await animate(960, t => {
          const p = incoming ? t : 1 - t;
          const y = 320 - 58 * p - 884 * p * (1 - p);
          flying.forEach((toy, i) => {
            const cx = x + (500 - x) * ease(p) + offsets[i];
            toy.setAttribute("transform", `translate(${cx} ${y}) scale(1.16)`);
          });
        });
        if (incoming) resting.removeAttribute("opacity");
        else resting.innerHTML = record;
        inside.replaceChildren();
        await animate(260, t => lid(.68 * (1 - ease(t))));
      }

      await move(moves[0], 0);
      await pause(500);
      await move(moves[1], 1);

      async function reveal() {
        question.setAttribute("visibility", "hidden");
        await animate(380, t => lid(ease(t)));
        const columns = Math.ceil(answer / 2);
        for (let i = 0; i < answer; i++) {
          const width = i < columns ? columns : answer - columns;
          const x = 500 + (i % columns - (width - 1) / 2) * 70;
          inside.insertAdjacentHTML("beforeend", ball(x, i < columns ? 92 : 164, 1.15));
        }
        await animate(500, t => {
          const y = 175 * (1 - t) ** 3 - 8 * Math.sin(Math.PI * t);
          inside.setAttribute("transform", `translate(0 ${y})`);
        });
        front.innerHTML = `<g fill="#fff">
          <g transform="translate(282 82)"><use class="hn-spark" href="#hn-glint"/></g>
          <g transform="translate(722 147)"><use class="hn-spark" href="#hn-glint"/></g>
          <g transform="translate(639 40)"><use class="hn-spark" href="#hn-glint"/></g>
        </g>`;
        await pause(1250);
        ctx.roundDone();
      }

      let answered = false, solved = false;
      question.setAttribute("visibility", "visible");
      cards.innerHTML = choices.map(card).join("");
      cards.querySelectorAll(".hn-card").forEach((button, index) => {
        function choose() {
          if (solved || button.hasAttribute("aria-disabled")) return;
          const correct = choices[index] === answer;
          button.setAttribute("aria-disabled", "true");
          button.setAttribute("tabindex", "-1");
          if (!answered) {
            answered = true;
            ctx.firstAnswer(correct);
          }
          if (!correct) {
            button.classList.add("hn-miss");
            return;
          }
          solved = true;
          button.classList.add("hn-win");
          cards.style.pointerEvents = "none";
          reveal();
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

    return { startRound, destroy };
  }
};
