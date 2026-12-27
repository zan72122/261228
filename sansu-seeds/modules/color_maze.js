window.SansuModules = window.SansuModules || {};
window.SansuModules["color_maze"] = {
  id: "color_maze",
  title: "いろを かえて わたる めいろ",
  room: "ronri",
  mock: { level: 1, step: 4 },
  difficulty: {
    steps: [
      { step: 1, desc: "盤面3×3・色は2色・最短5手まで" },
      { step: 2, desc: "盤面4×4・色は3色・最短5〜6手" },
      { step: 3, desc: "盤面4×4・色は3色・最短6〜8手・行き止まりあり" },
      { step: 4, desc: "盤面5×5・色は3〜4色・最短8〜10手" },
      { step: 5, desc: "盤面6×6・色は4色・最短10手以上・行き止まり多数" }
    ],
    levels: [
      { level: 1, desc: "違う色へだけ進む" },
      { level: 2, desc: "同じ色へだけ進む（ルール反転）" },
      { level: 3, desc: "踏む色の順番が決まっている" },
      { level: 4, desc: "踏むと色が変わる丸が混ざる" },
      { level: 5, desc: "途中の実を全部拾ってからゴール" },
      { level: 6, desc: "通れない丸（障害物）が増える" },
      { level: 7, desc: "色の順番＋実拾いの複合" },
      { level: 8, desc: "ゴールが2つあり正しい方を選ぶ" },
      { level: 9, desc: "一度通った丸には戻れない" },
      { level: 10, desc: "途中の看板でルールが反転に切り替わる" }
    ]
  },

  mount: function (stage, ctx) {
    "use strict";
    const side = 4, goal = side * side - 1;
    const palette = [
      { name: "あか", top: "#ff897c", mid: "#ff4859", bottom: "#ef244e", edge: "#cc2147" },
      { name: "あお", top: "#71d9ff", mid: "#329ffc", bottom: "#2277ef", edge: "#205ccc" },
      { name: "きいろ", top: "#fff683", mid: "#ffdc36", bottom: "#ffba16", edge: "#e99314" }
    ];
    const neighbors = Array.from({ length: goal + 1 }, (_, i) => {
      const list = [];
      if (i >= side) list.push(i - side);
      if (i % side > 0) list.push(i - 1);
      if (i % side < side - 1) list.push(i + 1);
      if (i + side <= goal) list.push(i + side);
      return list;
    });
    let starts = [], board, cells, current, answered, finished, timer;

    // 色は固定で、違う色の隣同士は常に双方向に通れる。足あとは判定に使わない。
    function shortestPath(colors) {
      const distance = colors.map(() => -1);
      const queue = [0];
      distance[0] = 0;
      for (let head = 0; head < queue.length; head++) {
        const here = queue[head];
        if (here === goal) return distance[here];
        for (const next of neighbors[here]) {
          if (distance[next] !== -1 || colors[next] === colors[here]) continue;
          distance[next] = distance[here] + 1;
          queue.push(next);
        }
      }
      return -1;
    }

    function generate(roundIndex) {
      if (roundIndex === 0 || !starts.length) starts = [0, 1, 2];
      const start = starts.splice(ctx.rand(starts.length), 1)[0];
      for (let attempt = 0; ; attempt++) {
        const colors = [start, ...Array.from({ length: goal }, () => ctx.rand(3))];
        // 乱数が偏り続けた場合も、6手の道を確保して同じ幅優先探索で検証する。
        if (attempt === 32) {
          [0, 1, 5, 6, 10, 14, 15].forEach((i, k) => { colors[i] = (start + k) % 3; });
        }
        const steps = shortestPath(colors);
        if (steps >= 5 && steps <= 7 && new Set(colors).size === 3) return colors;
      }
    }

    const styles = `
      <style>
        .cm-cell { cursor: pointer; outline: none; }
        .cm-cell:focus-visible .cm-hit { stroke: #6741b9; stroke-width: 4; }
        .cm-press, .cm-disc, .cm-star, .cm-light, .cm-rays {
          transform-box: fill-box;
          transform-origin: center;
        }
        .cm-press { pointer-events: none; }
        .cm-cell:active .cm-press { transform: scale(.95); }
        .cm-ring, .cm-mark, .cm-light, .cm-rays { opacity: 0; }
        .cm-visited .cm-mark, .cm-here .cm-ring { opacity: 1; }
        .cm-here .cm-mark { opacity: 0; }
        .cm-here .cm-disc { animation: cm-breathe 2.1s ease-in-out infinite; }
        .cm-miss .cm-disc { animation: cm-shake .32s ease-in-out; }
        .cm-won .cm-star { animation: cm-pop .86s ease-out both; }
        .cm-won .cm-light { animation: cm-glow .86s ease-out both; }
        .cm-won .cm-rays { animation: cm-flash .86s ease-out both; }
        @keyframes cm-breathe {
          0%, 100% { transform: scale(1.04); }
          50% { transform: scale(1.105); }
        }
        @keyframes cm-shake {
          16%, 50% { transform: translateX(-9px); }
          33%, 67% { transform: translateX(9px); }
          84% { transform: translateX(-4px); }
        }
        @keyframes cm-pop {
          0% { transform: scale(1); }
          32% { transform: scale(1.68) rotate(-10deg); }
          60% { transform: scale(1.22) rotate(6deg); }
          82% { transform: scale(1.46) rotate(-3deg); }
          100% { transform: scale(1.33); }
        }
        @keyframes cm-glow {
          from { transform: scale(.4); opacity: 0; }
          35%, 72% { transform: scale(1); opacity: 1; }
          to { transform: scale(.85); opacity: .7; }
        }
        @keyframes cm-flash {
          0% { transform: scale(.45) rotate(-20deg); opacity: 0; }
          35%, 65% { opacity: 1; }
          100% { transform: scale(1.16) rotate(10deg); opacity: 0; }
        }
      </style>`;

    const sky = `
      <defs>
        ${palette.map((color, i) => `
          <linearGradient id="cm-paint-${i}" x2="0" y2="1">
            <stop stop-color="${color.top}"/>
            <stop offset=".53" stop-color="${color.mid}"/>
            <stop offset="1" stop-color="${color.bottom}"/>
          </linearGradient>`).join("")}
        <linearGradient id="cm-gold" x2="0" y2="1">
          <stop stop-color="#fff79b"/><stop offset=".6" stop-color="#ffdd35"/>
          <stop offset="1" stop-color="#ffb71e"/>
        </linearGradient>
        <radialGradient id="cm-halo">
          <stop stop-color="white"/><stop offset=".46" stop-color="#fffbaa"/>
          <stop offset="1" stop-color="#ffed69" stop-opacity="0"/>
        </radialGradient>
        <path id="cm-twinkle" d="M0 -18 Q2 -2 14 0 Q2 2 0 18 Q-2 2 -14 0 Q-2 -2 0 -18Z"/>
        <path id="cm-star-shape" d="M0 -34 10 -13 33 -10 16 6 20 29 0 18 -20 29 -16 6 -33 -10 -10 -13Z"/>
      </defs>
      <g aria-hidden="true" fill="white" pointer-events="none">
        <path opacity=".32" d="M-600 213H45 C110 213 112 152 68 150 Q53 86 -28 93 H-600Z
          M1600 360H940 C879 360 877 307 917 299 Q931 229 1014 242 H1600Z"/>
        <path opacity=".37" d="M-600 465H-40 Q67 413 114 501 Q180 482 199 559
          Q275 571 278 721H-600Z M1600 453H1068 Q969 394 912 493 Q816 480 797 593
          Q732 615 727 721H1600Z"/>
        <path opacity=".63" d="M-600 554H-50 Q45 503 75 602 Q174 575 206 675 Q275 643 319 721
          H-600Z M1600 522H1078 Q994 473 957 572 Q884 544 854 633 Q766 618 733 721H1600Z"/>
        <g opacity=".9">
          <use href="#cm-twinkle" transform="translate(112 84) scale(1.1)"/>
          <use href="#cm-twinkle" transform="translate(157 313) scale(.78)"/>
          <use href="#cm-twinkle" transform="translate(58 398) scale(1.2)"/>
          <use href="#cm-twinkle" transform="translate(887 112) scale(1.33)"/>
          <use href="#cm-twinkle" transform="translate(826 247) scale(.7)"/>
          <use href="#cm-twinkle" transform="translate(881 429)"/>
          <circle cx="154" cy="115" r="4"/><circle cx="69" cy="278" r="5"/>
          <circle cx="133" cy="448" r="4"/><circle cx="934" cy="79" r="5"/>
          <circle cx="852" cy="166" r="4"/><circle cx="956" cy="401" r="4"/>
        </g>
      </g>`;

    const flag = `
      <g stroke="#56458e" stroke-linejoin="round" stroke-linecap="round">
        <path d="M-17 -29V28" stroke-width="10"/>
        <path d="M-17 -29V28" stroke="white" stroke-width="4"/>
        <path d="M-17 -25 C0 -38 10 -15 29 -26 L29 4 C11 16 0 -5 -17 7Z"
              fill="white" stroke-width="4"/>
        <path d="M-14 2 C1 -8 12 11 26 2 V-5 C13 5 3 -11 -14 -4Z" fill="#e3dcff" stroke="none"/>
        <circle cx="-17" cy="-29" r="5" fill="white" stroke-width="3"/>
      </g>`;
    const star = `
      <circle class="cm-light" r="99" fill="url(#cm-halo)"/>
      <g class="cm-rays" fill="#fffdd1" stroke="white" stroke-width="3">
        ${Array.from({ length: 8 }, (_, i) =>
          `<use href="#cm-twinkle" transform="rotate(${i * 45}) translate(0 -79) scale(.76)"/>`).join("")}
      </g>
      <g class="cm-star" stroke-linejoin="round">
        <use href="#cm-star-shape" fill="white" stroke="white" stroke-width="12"/>
        <use href="#cm-star-shape" fill="url(#cm-gold)" stroke="#bc631a" stroke-width="5"/>
        <path d="M-19 -6 -7 -8 0 -22" fill="none" stroke="#fffde1" stroke-width="5" stroke-linecap="round"/>
      </g>`;

    function drawCell(color, index) {
      const x = 275 + index % side * 150;
      const y = 135 + Math.floor(index / side) * 150;
      const label = index === 0 ? "はた、" : index === goal ? "ほし、" : "";
      return `
        <g class="cm-cell" transform="translate(${x} ${y})" role="button" tabindex="0"
           aria-label="${label}${palette[color].name}" data-color="${color}">
          <circle class="cm-hit" r="70" fill="transparent"/>
          <g class="cm-press">
            <g class="cm-disc">
              <circle cy="7" r="55" fill="#7151b5" opacity=".2"/>
              <g class="cm-ring">
                <circle r="65" fill="#8e69df"/>
                <circle r="62" fill="white"/>
              </g>
              <circle cy="2" r="55" fill="${palette[color].edge}"/>
              <circle cy="-2" r="52" fill="url(#cm-paint-${color})"/>
              <path d="M-47 -8 A48 48 0 0 1 47 -8 A49 49 0 0 0 -47 -8" fill="white" opacity=".36"/>
              <path d="M-36 -24 Q-29 -36 -14 -40" fill="none" stroke="white" stroke-width="8"
                    opacity=".82" stroke-linecap="round"/>
              <circle cx="-41" cy="-12" r="3.5" fill="white" opacity=".77"/>
              ${index === 0 ? flag : index === goal ? star : ""}
              <circle class="cm-mark" cy="${index === 0 ? 26 : 0}" r="10" fill="white" fill-opacity=".68"
                      stroke="#562e82" stroke-opacity=".21" stroke-width="2.5"/>
            </g>
          </g>
        </g>`;
    }

    function record(correct) {
      if (answered) return;
      answered = true;
      ctx.firstAnswer(correct);
    }

    function tap(next) {
      if (finished || next === current) return;
      const cell = cells[next];
      const adjacent = neighbors[current].includes(next);
      if (!adjacent || board[current] === board[next]) {
        if (adjacent) record(false);
        cell.classList.remove("cm-miss");
        cell.getBoundingClientRect(); // 連続タップでも揺れを最初から再生する。
        cell.classList.add("cm-miss");
        return;
      }

      cells[current].classList.remove("cm-here");
      cells[current].removeAttribute("aria-current");
      cells[current].classList.add("cm-visited");
      current = next;
      cell.classList.remove("cm-miss");
      cell.classList.add("cm-here");
      cell.setAttribute("aria-current", "location");
      if (current === goal) {
        finished = true;
        record(true);
        cell.classList.add("cm-won");
        timer = setTimeout(() => ctx.roundDone(), 920);
      }
    }

    const background = stage.style.background;
    stage.style.background = "radial-gradient(ellipse at center, #f7efff, transparent 74%), linear-gradient(#c3b1fc, #ebd7ff)";

    function startRound(roundIndex) {
      clearTimeout(timer);
      board = generate(roundIndex);
      current = 0;
      answered = finished = false;
      stage.innerHTML = styles + sky + `
        <path d="M275 135H725 M275 285H725 M275 435H725 M275 585H725
                 M275 135V585 M425 135V585 M575 135V585 M725 135V585"
              fill="none" stroke="#aa91dc" stroke-opacity=".59" stroke-width="8"/>
        ${board.map(drawCell).join("")}`;
      cells = stage.querySelectorAll(".cm-cell");
      cells[0].classList.add("cm-here");
      cells[0].setAttribute("aria-current", "location");
      cells.forEach((cell, i) => {
        cell.addEventListener("click", () => tap(i));
        cell.addEventListener("keydown", event => {
          if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            if (!event.repeat) tap(i);
          }
        });
      });
    }

    function destroy() {
      finished = true;
      clearTimeout(timer);
      stage.replaceChildren();
      stage.style.background = background;
      cells = null;
    }

    return { startRound, destroy };
  }
};
