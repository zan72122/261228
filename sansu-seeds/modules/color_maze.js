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

  mount: function mount(stage, ctx) {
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
    const demoKey = "sansu_color_maze_demo_v2", demoDuration = 3600;
    const moveDuration = 400, feastDuration = 1680;
    const awayDuration = 900, closerDuration = 500;
    let starts = [], board, cells, current, answered, finished, timer;
    let tutorial, history, guides, replay, demoMiss;
    let banana, monkey, moving, listeners, reactionTimer;

    // 色は固定で、違う色の隣同士は常に双方向に通れる。足あとは判定に使わない。
    function shortestPath(colors, from = 0) {
      const distance = colors.map(() => -1);
      const queue = [from];
      distance[from] = 0;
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
          colors[side] = start;
        }
        if (!neighbors[0].some(i => colors[i] === start)) continue;
        const steps = shortestPath(colors);
        if (steps >= 5 && steps <= 7 && new Set(colors).size === 3) return colors;
      }
    }

    const styles = `
      <style>
        .cm-cell, .cm-replay { cursor: pointer; outline: none; }
        .cm-cell:focus-visible .cm-hit, .cm-replay:focus-visible .cm-hit { stroke: #6741b9; stroke-width: 4; }
        .cm-press, .cm-disc, .cm-demo-banana, .cm-cross, .cm-sparks, .cm-next, .cm-pair, .cm-back,
        .cm-banana, .cm-banana use, .cm-body, .cm-tail, .cm-arm, .cm-eyes, .cm-smile,
        .cm-mouth, .cm-cheek, .cm-ear, .cm-drop, .cm-hearts {
          transform-box: fill-box;
          transform-origin: center;
        }
        .cm-press { pointer-events: none; }
        .cm-cell:active .cm-press, .cm-replay:active .cm-press { transform: scale(.95); }
        .cm-mark { opacity: 0; }
        .cm-visited .cm-mark { opacity: 1; }
        .cm-here .cm-mark { opacity: 0; }
        .cm-miss .cm-disc { animation: cm-shake .32s ease-in-out; }
        .cm-banana { transition: transform ${moveDuration}ms ease-in-out; }
        .cm-demo-banana { animation: cm-flight ${demoDuration}ms ease-in-out both; }
        .cm-demo-miss .cm-disc { animation: cm-shake .32s ease-in-out 1.15s; }
        .cm-cross { animation: cm-block .92s ease-out 1.15s both; }
        .cm-trail { animation: cm-fade 1.32s ease-in-out 2.18s both; }
        .cm-sparks { animation: cm-flash 1.04s ease-out 2.48s both; }
        .cm-next { animation: cm-pulse 1.65s ease-in-out infinite; }
        .cm-pair { animation: cm-compare 1.1s ease-in-out both; }
        .cm-back { animation: cm-beacon 1.1s ease-in-out infinite; }
        .cm-arrow { animation: cm-fade 1.6s ease-in-out both; }
        @keyframes cm-flight {
          0% { transform: scale(.35); opacity: 0; }
          12%, 18%, 55%, 61% { transform: none; opacity: 1; }
          32%, 43% { transform: var(--cm-stop); }
          80%, 88% { transform: var(--cm-go); opacity: 1; }
          100% { transform: var(--cm-go) scale(.6); opacity: 0; }
        }
        @keyframes cm-block {
          0%, 100% { transform: scale(.6); opacity: 0; }
          18% { transform: scale(1.2); opacity: 1; }
          34%, 75% { transform: scale(1); opacity: 1; }
        }
        @keyframes cm-fade {
          0%, 100% { opacity: 0; }
          12%, 68% { opacity: 1; }
        }
        @keyframes cm-pulse {
          0% { transform: scale(.95); opacity: .35; }
          35% { opacity: 1; }
          100% { transform: scale(1.12); opacity: 0; }
        }
        @keyframes cm-compare {
          0%, 100% { opacity: 0; }
          16%, 62% { opacity: 1; transform: scale(1.08); }
          39% { opacity: .4; transform: scale(.94); }
        }
        @keyframes cm-beacon {
          0%, 100% { opacity: 1; }
          50% { opacity: .3; transform: scale(1.06); }
        }
        @keyframes cm-shake {
          16%, 50% { transform: translateX(-9px); }
          33%, 67% { transform: translateX(9px); }
          84% { transform: translateX(-4px); }
        }
        @keyframes cm-flash {
          0% { transform: scale(.45) rotate(-20deg); opacity: 0; }
          35%, 65% { opacity: 1; }
          100% { transform: scale(1.16) rotate(10deg); opacity: 0; }
        }

        .cm-body { transform-origin: center bottom; }
        .cm-tail { transform-origin: left bottom; }
        .cm-eyes { animation: cm-blink 4.2s ease-in-out infinite; }
        .cm-arm { transform-origin: left top; transform: rotate(42deg) scale(.76); }
        .cm-mouth, .cm-happy, .cm-hearts { opacity: 0; }
        .cm-exc-0 .cm-tail { animation: cm-swish 3s ease-in-out infinite; }
        .cm-exc-0 .cm-smile { transform: scale(.72, .58); }
        .cm-exc-1 .cm-right, .cm-exc-2 .cm-arm { animation: cm-wave .78s ease-in-out infinite; }
        .cm-exc-2 .cm-left { animation-delay: -.2s; }
        .cm-exc-2 .cm-smile { transform: scale(1.32, 1.4); }
        .cm-exc-2 .cm-body { animation: cm-sway .93s ease-in-out infinite; }
        .cm-exc-3 .cm-arm { transform: rotate(-88deg) scale(1.2); }
        .cm-exc-3 .cm-body { animation: cm-jump .52s ease-in-out infinite; }
        .cm-exc-3 .cm-smile, .cm-feast .cm-smile { opacity: 0; }
        .cm-exc-3 .cm-mouth, .cm-feast .cm-mouth { opacity: 1; }
        @keyframes cm-swish {
          0%, 100% { transform: rotate(-6deg); }
          50% { transform: rotate(7deg); }
        }
        @keyframes cm-blink {
          0%, 84%, 90%, 100% { transform: scaleY(1); }
          87% { transform: scaleY(.08); }
        }
        @keyframes cm-wave {
          0%, 100% { transform: rotate(-52deg) scale(1.08); }
          50% { transform: rotate(-92deg) scale(1.18); }
        }
        @keyframes cm-sway {
          0%, 100% { transform: rotate(-4deg) scaleY(.96); }
          50% { transform: rotate(4deg) scaleY(1.02); }
        }
        @keyframes cm-jump {
          0%, 100% { transform: scale(1.04, .96); }
          46% { transform: translateY(-8px); }
        }

        /* 残り手数の変化に合わせ、一時的に喜びの動きを上書きする。 */
        .cm-away .cm-body { animation: cm-sink ${awayDuration}ms ease-in-out; }
        .cm-away .cm-arm { animation: cm-lower ${awayDuration}ms ease-in-out; }
        .cm-away .cm-ear { animation: cm-droop ${awayDuration}ms ease-in-out; }
        .cm-away .cm-smile { transform: scale(.85, -.7); }
        .cm-drop { opacity: 0; }
        .cm-away .cm-drop { animation: cm-drip ${awayDuration}ms ease-out; }
        .cm-closer .cm-body { animation: cm-hop ${closerDuration}ms ease-in-out; }
        .cm-closer .cm-ear { animation: cm-perk ${closerDuration}ms ease-in-out; }
        @keyframes cm-sink {
          26%, 76% { transform: translateY(3px) scaleY(.86); }
        }
        @keyframes cm-lower {
          0% { transform: rotate(16deg) scale(.9); }
          24%, 78% { transform: rotate(51deg) scale(1.06); }
        }
        @keyframes cm-droop {
          28%, 76% { transform: translateY(10px) scale(.92, 1.08); }
        }
        @keyframes cm-drip {
          8% { transform: translateY(-6px) scale(.3); opacity: 0; }
          27%, 55% { opacity: 1; }
          80% { transform: translateY(17px); opacity: 0; }
        }
        @keyframes cm-hop {
          16%, 82% { transform: scale(1.03, .95); }
          48% { transform: translateY(-10px); }
        }
        @keyframes cm-perk {
          42% { transform: translateY(-8px) scale(1.08); }
        }

        /* 手渡し、3回のかじり動作、両手を上げてジャンプ。 */
        .cm-feast ~ .cm-banana use { animation: cm-bites ${feastDuration}ms ease-in-out both; }
        .cm-feast .cm-arm { animation: cm-catch ${feastDuration}ms ease-in-out both; }
        .cm-feast .cm-left { --cm-grip: translate(2px, 16px) rotate(-113deg) scale(.46); }
        .cm-feast .cm-right { --cm-grip: translate(2px, 5px) rotate(-124deg) scale(.53); }
        .cm-feast .cm-cheek { animation: cm-puff .3s ease-in-out .32s 3; }
        .cm-feast .cm-mouth { animation: cm-chew .3s ease-in-out .32s 3; }
        .cm-feast .cm-eyes { opacity: 0; }
        .cm-feast .cm-happy { opacity: 1; }
        .cm-feast .cm-hearts { animation: cm-burst .9s ease-out .75s both; }
        .cm-feast .cm-body { animation: cm-delight .54s ease-in-out 1.12s both; }
        @keyframes cm-bites {
          0% { transform: none; }
          19%, 26% { transform: translate(46px, -28px) scale(.56); }
          30%, 44% { transform: translate(46px, -32px) scale(.39); }
          48%, 62% { transform: translate(46px, -35px) scale(.23); }
          66%, 100% { transform: translate(46px, -39px) scale(0); }
        }
        @keyframes cm-catch {
          0%, 77%, 100% { transform: rotate(-88deg) scale(1.2); }
          19%, 26% { transform: var(--cm-grip); }
          66% { transform: translateY(4px) rotate(-154deg) scale(.52); }
        }
        @keyframes cm-chew {
          55% { transform: scale(1.13, .18); }
        }
        @keyframes cm-puff {
          55% { transform: scale(1.64); }
        }
        @keyframes cm-burst {
          0% { transform: scale(.78); opacity: 0; }
          24%, 72% { opacity: 1; }
          100% { transform: translateY(-26px) scale(1.2); opacity: 0; }
        }
        @keyframes cm-delight {
          0%, 100% { transform: none; }
          14%, 87% { transform: scale(1.07, .91); }
          49% { transform: translateY(-18px) scale(.98, 1.03); }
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
        <path id="cm-peel" d="M-37 10 C-18 17 12 4 19 -17 Q21 -22 18 -28 L27 -32
          L31 -21 C48 7 22 34 -7 31 Q-28 29 -37 16Z"/>
        <g id="cm-fruit" stroke-linejoin="round" stroke-linecap="round">
          <use href="#cm-peel" fill="white" stroke="white" stroke-width="9"/>
          <use href="#cm-peel" fill="url(#cm-gold)" stroke="#85431d" stroke-width="4"/>
          <path d="M-29 20 Q12 37 33 -7 C37 21 -5 44 -29 20" fill="#f79814"/>
          <path d="M-20 16 Q11 16 23 -11" fill="none" stroke="#fffbc1" stroke-width="4"/>
          <path d="M-38 10 L-31 12 -33 20 -38 16Z M17 -28 L27 -33 29 -28 19 -24Z"
                fill="#713c25" stroke="#713c25" stroke-width="2"/>
        </g>
        <linearGradient id="cm-leaf" x2=".12" y2="1">
          <stop stop-color="#b9ed57"/><stop offset="1" stop-color="#32bd78"/>
        </linearGradient>
        <linearGradient id="cm-fur" x2="0" y2="1">
          <stop stop-color="#c87941"/><stop offset="1" stop-color="#934625"/>
        </linearGradient>
        <path id="cm-heart" d="M0 10 C-25 -6 -8 -18 0 -8 C8 -18 25 -6 0 10Z"
              fill="#ff5380" stroke="white" stroke-width="2.5"/>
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

    const tree = `
      <g class="cm-tree" aria-hidden="true" pointer-events="none" stroke-linejoin="round" stroke-linecap="round">
        <ellipse cx="132" cy="201" rx="63" ry="10" fill="#7856b3" opacity=".18"/>
        <path d="M111 197 Q139 147 136 72 L159 72 Q150 145 154 197 Q129 206 111 197Z"
              fill="#ffbf57" stroke="#a45e32" stroke-width="4"/>
        <path d="M114 196 Q141 139 137 83 L147 86 Q150 134 126 199Z" fill="#ffe48b"/>
        <path d="M132 128 Q141 138 152 137 M124 158 Q137 171 152 169 M136 99 Q143 107 154 106"
              fill="none" stroke="#cf8237" stroke-width="4"/>
        <g fill="url(#cm-leaf)" stroke="#18865a" stroke-width="3.5">
          <path d="M132 200 Q87 207 73 178 Q91 173 107 186 Q95 174 99 163 Q118 166 132 200Z"/>
          <path d="M139 200 Q148 170 176 165 Q174 177 163 185 Q177 177 192 182 Q179 205 139 200Z"/>
          <path d="M145 78 C110 61 94 29 100 13 Q142 11 149 62 Q164 9 212 15 Q208 48 145 78Z"/>
          <path d="M147 78 Q79 94 30 55 Q45 30 78 31 L87 40 85 32 Q124 32 147 78Z"/>
          <path d="M148 75 C180 14 256 31 286 65 Q253 78 222 75 L216 64 213 74 Q170 66 148 75Z"/>
          <path d="M148 75 C111 58 55 82 60 150 Q80 146 96 127 L92 113 101 121 Q119 87 148 75Z"/>
          <path d="M148 75 Q206 43 234 109 Q210 112 189 100 L188 91 182 96Z"/>
        </g>
        <path d="M48 55 Q94 46 147 76 Q204 46 264 61 M71 133 Q97 85 143 76 M148 76 Q132 41 111 26"
              fill="none" stroke="#208d55" stroke-width="4"/>
        <path d="M146 76 Q179 72 181 111" fill="none" stroke="#217d46" stroke-width="9"/>
        <g transform="translate(181 107)" fill="url(#cm-gold)" stroke="#98501d" stroke-width="2.5">
          ${[-1, 1].map(sign => `
            <g transform="scale(${sign} 1)">
              <path d="M0 9 Q11 33 30 30 Q25 49 7 43 Q-8 38 0 9Z"/>
              <path d="M0 -5 Q12 14 32 8 Q30 25 13 24 Q-5 24 0 -5Z"/>
              <path d="M0 -5 Q1 16 17 26 Q1 34 -5 19 Q-9 7 0 -5Z"/>
              <path d="M30 10 L32 8 M28 31 L30 29" stroke="#743d1f" stroke-width="4"/>
            </g>`).join("")}
          <path d="M-6 -3 Q0 -10 6 -3 L3 2 H-3Z" fill="#8ec741"/>
        </g>
      </g>`;

    // 左右を鏡写しにして、それぞれの肩 (0, 0) を回転の支点にする。
    function arm(sideName, sign) {
      return `
        <g transform="translate(${sign * 18} -28) scale(${sign} 1)">
          <g class="cm-arm cm-${sideName}">
            <path d="M0 0 Q9 17 29 19" fill="none" stroke-width="16"/>
            <path d="M0 0 Q9 17 29 19" fill="none" stroke="#ac592f" stroke-width="10"/>
            <path d="M23 15 C17 7 25 6 28 11 C42 6 43 30 28 27 Q21 26 23 15Z" fill="#ffcd94"/>
          </g>
        </g>`;
    }

    const monkeyArt = `
      <g class="cm-monkey" transform="translate(${position(goal)})" pointer-events="none" aria-hidden="true">
        <g transform="translate(46 6)" stroke="#67331f" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">
          <ellipse cy="5" rx="33" ry="7" fill="#59347d" opacity=".23" stroke="none"/>
          <g class="cm-body">
            <g class="cm-tail" fill="none">
              <path d="M14 -7 C68 9 93 -43 69 -48 C50 -52 49 -25 64 -31" stroke-width="15"/>
              <path d="M14 -7 C68 9 93 -43 69 -48 C50 -52 49 -25 64 -31" stroke="#b86634" stroke-width="9"/>
            </g>
            <ellipse cy="-19" rx="23" ry="24" fill="url(#cm-fur)"/>
            <ellipse cy="-16" rx="14" ry="16" fill="#ffce91" stroke="none"/>
            ${[-1, 1].map(sign => `
              <g transform="scale(${sign} 1)">
                <ellipse cx="18" cy="-5" rx="12" ry="10" fill="#99502b"/>
                <ellipse cx="14" cy="1" rx="10" ry="8" fill="#ffcc93"/>
                <g class="cm-ear">
                  <circle cx="32" cy="-56" r="13" fill="#bb6a35"/>
                  <circle cx="33" cy="-56" r="8" fill="#ffaf85" stroke="none"/>
                </g>
              </g>`).join("")}
            <path d="M-34 -59 Q-33 -83 -10 -88 Q-17 -92 -15 -96 Q-5 -95 0 -91 Q6 -97 13 -95
                     L9 -88 Q33 -83 34 -59 C37 -17 -37 -17 -34 -59Z" fill="url(#cm-fur)"/>
            <path d="M0 -72 C-15 -85 -32 -71 -26 -56 C-36 -28 3 -23 21 -34
                     Q33 -42 26 -56 C32 -71 15 -85 0 -72Z" fill="#ffda9f" stroke="none"/>
            <g stroke="none">
              ${[-1, 1].map(sign => `
                <g class="cm-cheek">
                  <ellipse cx="${sign * 20}" cy="-46" rx="8" ry="7" fill="#ffda9f"/>
                  <ellipse cx="${sign * 20}" cy="-46" rx="6" ry="4" fill="#ff9476"/>
                </g>`).join("")}
              <g class="cm-eyes" fill="#431f19">
                <ellipse cx="-12" cy="-57" rx="4.8" ry="6"/>
                <ellipse cx="12" cy="-57" rx="4.8" ry="6"/>
                <circle cx="-13" cy="-59" r="1.7" fill="white"/>
                <circle cx="11" cy="-59" r="1.7" fill="white"/>
              </g>
              <ellipse cy="-50" rx="3.4" ry="2.5" fill="#70341c"/>
            </g>
            <path class="cm-happy" d="M-17 -55 Q-12 -64 -7 -55 M7 -55 Q12 -64 17 -55" fill="none" stroke-width="4"/>
            <path class="cm-smile" d="M-7 -43 Q0 -36 7 -43" fill="none"/>
            <g class="cm-mouth" stroke="none">
              <path d="M-10 -45 Q0 -43 10 -45 C10 -30 -10 -30 -10 -45Z" fill="#602327"/>
              <path d="M-7 -37 Q0 -42 7 -37 Q0 -30 -7 -37Z" fill="#ff7e80"/>
            </g>
            ${arm("left", -1)}${arm("right", 1)}
          </g>
          <g class="cm-drop" stroke="#2466aa" fill="#68ddff">
            <path d="M52 -91 C51 -85 44 -80 44 -74 A8 8 0 0 0 60 -74 C60 -80 53 -85 52 -91Z"/>
            <path d="M49 -76 L49 -74" stroke="white"/>
          </g>
          <g class="cm-hearts" fill="#ffea5c" stroke="white" stroke-width="2">
            <use href="#cm-heart" transform="translate(-57 -76) rotate(-18)"/>
            <use href="#cm-heart" transform="translate(36 -107) rotate(15) scale(.87)"/>
            <use href="#cm-heart" transform="translate(80 -61) rotate(24) scale(1.1)"/>
            <use href="#cm-twinkle" transform="translate(-70 -28) scale(.7)"/>
            <use href="#cm-twinkle" transform="translate(-17 -106) scale(.66)"/>
            <use href="#cm-twinkle" transform="translate(70 -93) scale(.6)"/>
          </g>
        </g>
      </g>`;

    const replayButton = `
      <g class="cm-replay" transform="translate(930 70)" role="button" tabindex="0" aria-label="おてほん">
        <circle class="cm-hit" r="47" fill="transparent"/>
        <g class="cm-press">
          <circle cy="4" r="39" fill="#8b69d4"/>
          <circle r="39" fill="white" stroke="#a38ae7" stroke-width="3"/>
          <path d="M-10 -17 18 0 -10 17Z" fill="#7852c9" stroke="#7852c9" stroke-width="6" stroke-linejoin="round"/>
        </g>
      </g>`;

    function position(index) {
      return [275 + index % side * 150, 135 + Math.floor(index / side) * 150];
    }

    function direction(from, to) {
      if (to === from + 1) return 0;
      if (to === from - 1) return 180;
      return to > from ? 90 : -90;
    }

    function drawCell(color, index) {
      const [x, y] = position(index);
      const label = index === 0 ? "バナナのき、" : index === goal ? "おさるさん、" : "";
      return `
        <g class="cm-cell" transform="translate(${x} ${y})" role="button" tabindex="0"
           aria-label="${label}${palette[color].name}" data-color="${color}">
          <circle class="cm-hit" r="70" fill="transparent"/>
          <g class="cm-press">
            <g class="cm-disc">
              <circle cy="7" r="55" fill="#7151b5" opacity=".2"/>
              <circle cy="2" r="55" fill="${palette[color].edge}"/>
              <circle cy="-2" r="52" fill="url(#cm-paint-${color})"/>
              <path d="M-47 -8 A48 48 0 0 1 47 -8 A49 49 0 0 0 -47 -8" fill="white" opacity=".36"/>
              <path d="M-36 -24 Q-29 -36 -14 -40" fill="none" stroke="white" stroke-width="8"
                    opacity=".82" stroke-linecap="round"/>
              <circle cx="-41" cy="-12" r="3.5" fill="white" opacity=".77"/>
              <circle class="cm-mark" cy="${index === 0 ? 26 : 0}" r="10" fill="white" fill-opacity=".68"
                      stroke="#562e82" stroke-opacity=".21" stroke-width="2.5"/>
            </g>
          </g>
        </g>`;
    }

    function showGuides() {
      // すぐ次の丸に進んでも、色比べの絵はフェードが終わるまで残す。
      const targets = guides.querySelector(".cm-targets");
      targets.replaceChildren();
      if (finished) return;
      const moves = neighbors[current].filter(i => board[i] !== board[current]);
      const previous = history[history.length - 2];
      if (tutorial) {
        targets.innerHTML = moves.map(i => `
          <g transform="translate(${position(i)})" fill="none">
            <g class="cm-next">
              <circle r="64" stroke="#fff9bb" stroke-width="11"/>
              <circle r="64" stroke="url(#cm-gold)" stroke-width="7"/>
            </g>
          </g>`).join("");
      }
      if (moves.length === 1 && moves[0] === previous) {
        const curve = "M36 -33 Q75 -86 114 -33 M91 -36 L114 -33 116 -56";
        targets.insertAdjacentHTML("beforeend", `
          <g transform="translate(${position(previous)})">
            <circle class="cm-back" r="60" fill="none" stroke="white" stroke-width="7"/>
          </g>
          <g class="cm-arrow" transform="translate(${position(current)}) rotate(${direction(current, previous)})"
             fill="none" stroke-linecap="round" stroke-linejoin="round">
            <path d="${curve}" stroke="#6843b2" stroke-width="16"/>
            <path d="${curve}" stroke="white" stroke-width="8"/>
          </g>`);
      }
    }

    function compareColors(next) {
      guides.querySelector(".cm-pair")?.remove();
      guides.insertAdjacentHTML("beforeend", `
        <g class="cm-pair" stroke="white" stroke-width="4">
          <circle cx="470" cy="34" r="23" fill="url(#cm-paint-${board[current]})"/>
          <circle cx="530" cy="34" r="23" fill="url(#cm-paint-${board[next]})"/>
        </g>`);
    }

    function hasSeenDemo() {
      // 保存できない環境でも「もういちど」で作り直す mount 間で共有する。
      if (mount.demoSeen) return true;
      try { return localStorage.getItem(demoKey) !== null; }
      catch { return false; }
    }

    function playDemo() {
      if (demoMiss || moving || finished) return;
      if (replay) replay.setAttribute("display", "none");
      banana.setAttribute("display", "none");
      cells.forEach(cell => cell.classList.remove("cm-miss"));
      // 同色の隣があり、ゴールへ到達できるので、異色の隣は必ず最短経路の一歩目。
      const blocked = neighbors[0].find(i => board[i] === board[0]);
      const open = neighbors[0].find(i => board[i] !== board[0]);
      const [sx, sy] = position(0), [bx, by] = position(blocked), [ox, oy] = position(open);
      const cross = "M-21 -21 21 21 M-21 21 21 -21";
      demoMiss = cells[blocked];
      demoMiss.classList.add("cm-demo-miss");
      guides.querySelector(".cm-pair")?.remove();
      // デモ中に押して終了後に離した場合も、丸を押下先にしない。
      guides.querySelector(".cm-targets").innerHTML = `
        <rect width="1000" height="720" fill="transparent" pointer-events="all" cursor="pointer"/>
        <g transform="translate(${bx} ${by})">
          <g class="cm-cross" stroke-linecap="round">
            <path d="${cross}" stroke="white" stroke-width="23"/>
            <path d="${cross}" stroke="#59358c" stroke-width="13"/>
          </g>
        </g>
        <g class="cm-trail" transform="translate(${sx} ${sy}) rotate(${direction(0, open)})" stroke-linecap="round">
          <path d="M68 0H95" stroke="#fff79b" stroke-width="25" opacity=".6"/>
          <path d="M68 0H95" stroke="#ffba19" stroke-width="15"/>
          <path d="M68 0H95" stroke="#fff9b1" stroke-width="6"/>
        </g>
        <g transform="translate(${ox} ${oy})">
          <g class="cm-sparks" fill="#fffbc1" stroke="#ffba19" stroke-width="3">
            ${Array.from({ length: 8 }, (_, i) =>
              `<use href="#cm-twinkle" transform="rotate(${i * 45 + 22.5}) translate(0 -72) scale(.8)"/>`).join("")}
          </g>
        </g>
        <g transform="translate(${sx} ${sy})">
          <g class="cm-demo-banana" style="--cm-stop: translate(${(bx - sx) / 2}px, ${(by - sy) / 2}px);
                                           --cm-go: translate(${ox - sx}px, ${oy - sy}px)">
            <circle r="55" fill="url(#cm-halo)"/>
            <use href="#cm-fruit"/>
          </g>
        </g>`;
      stage.addEventListener("touchstart", finishDemo, { capture: true, passive: false });
      stage.addEventListener("click", finishDemo, true);
      timer = setTimeout(finishDemo, demoDuration);
    }

    function clearPlayback() {
      clearTimeout(timer);
      clearTimeout(reactionTimer);
      stage.removeEventListener("touchstart", finishDemo, true);
      stage.removeEventListener("click", finishDemo, true);
      demoMiss?.classList.remove("cm-demo-miss");
      demoMiss = null;
    }

    function finishDemo(event) {
      // キャプチャ段階でスキップし、タッチ後の合成 click も抑止する。
      if (event) {
        event.preventDefault();
        event.stopPropagation();
      }
      clearPlayback();
      try { localStorage.setItem(demoKey, "1"); }
      catch { mount.demoSeen = true; }
      banana.removeAttribute("display");
      replay?.removeAttribute("display");
      showGuides();
    }

    function record(correct) {
      if (answered) return;
      answered = true;
      ctx.firstAnswer(correct);
    }

    function updateMonkey(next = current) {
      clearTimeout(reactionTimer);
      const steps = shortestPath(board, next);
      const level = steps >= 5 ? 0 : steps >= 3 ? 1 : steps === 2 ? 2 : 3;
      const sameLevel = monkey.classList.contains(`cm-exc-${level}`);
      monkey.setAttribute("class", steps === 0 ? "cm-monkey cm-feast" : `cm-monkey cm-exc-${level}`);
      if (next === current || steps === 0) return;

      const before = shortestPath(board, current);
      if (steps === before || (steps < before && !sameLevel)) return;
      const away = steps > before;
      const reaction = away ? "cm-away" : "cm-closer";
      monkey.getBoundingClientRect(); // 同じ反応が続いても最初から再生する。
      monkey.classList.add(reaction);
      reactionTimer = setTimeout(() => monkey.classList.remove(reaction), away ? awayDuration : closerDuration);
    }

    function bananaPosition(index) {
      const [x, y] = position(index);
      return `translate(${x}px, ${y}px)`;
    }

    function tap(next) {
      if (demoMiss || moving || finished || next === current) return;
      const cell = cells[next];
      const adjacent = neighbors[current].includes(next);
      if (!adjacent || board[current] === board[next]) {
        if (adjacent) {
          record(false);
          if (tutorial) compareColors(next);
        }
        cell.classList.remove("cm-miss");
        cell.getBoundingClientRect(); // 連続タップでも揺れを最初から再生する。
        cell.classList.add("cm-miss");
        return;
      }

      moving = true;
      cell.classList.remove("cm-miss");
      // 移動中に押して到着後に離したタップも、次の一手にしない。
      guides.querySelector(".cm-targets").innerHTML =
        '<rect width="1000" height="720" fill="transparent" pointer-events="all"/>';
      banana.style.transform = bananaPosition(next);
      if (next !== goal) updateMonkey(next);
      timer = setTimeout(() => arrive(next), moveDuration);
    }

    function arrive(next) {
      moving = false;
      cells[current].classList.remove("cm-here");
      cells[current].removeAttribute("aria-current");
      cells[current].classList.add("cm-visited");
      replay?.remove();
      replay = null;
      if (next === history[history.length - 2]) history.pop();
      else history.push(next);
      current = next;
      cells[current].classList.add("cm-here");
      cells[current].setAttribute("aria-current", "location");
      finished = current === goal;
      if (finished) updateMonkey();
      showGuides();
      if (finished) {
        record(true);
        timer = setTimeout(() => ctx.roundDone(), feastDuration);
      }
    }

    function bindTap(element, action) {
      element.addEventListener("click", action, { signal: listeners.signal });
      element.addEventListener("keydown", event => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          if (!event.repeat) action();
        }
      }, { signal: listeners.signal });
    }

    const background = stage.style.background;
    stage.style.background = "radial-gradient(ellipse at center, #f7efff, transparent 74%), linear-gradient(#c3b1fc, #ebd7ff)";

    function startRound(roundIndex) {
      clearPlayback();
      listeners?.abort();
      listeners = new AbortController();
      board = generate(roundIndex);
      current = 0;
      history = [0];
      tutorial = roundIndex === 0;
      const canReplay = tutorial && hasSeenDemo();
      answered = finished = moving = false;
      stage.innerHTML = styles + sky + `
        ${tree}
        <path d="M275 135H725 M275 285H725 M275 435H725 M275 585H725
                 M275 135V585 M425 135V585 M575 135V585 M725 135V585"
              fill="none" stroke="#aa91dc" stroke-opacity=".59" stroke-width="8"/>
        ${board.map(drawCell).join("")}
        <g class="cm-guides" aria-hidden="true" pointer-events="none"><g class="cm-targets"></g></g>
        ${canReplay ? replayButton : ""}
        ${monkeyArt}
        <g class="cm-banana" style="transform: ${bananaPosition(0)}" aria-hidden="true" pointer-events="none">
          <use href="#cm-fruit"/>
        </g>`;
      banana = stage.querySelector(".cm-banana");
      monkey = stage.querySelector(".cm-monkey");
      updateMonkey();
      cells = stage.querySelectorAll(".cm-cell");
      cells[0].classList.add("cm-here");
      cells[0].setAttribute("aria-current", "location");
      cells.forEach((cell, i) => bindTap(cell, () => tap(i)));
      guides = stage.querySelector(".cm-guides");
      guides.addEventListener("animationend", event => {
        if (event.target.matches(".cm-pair, .cm-arrow")) event.target.remove();
      }, { signal: listeners.signal });
      replay = stage.querySelector(".cm-replay");
      if (replay) bindTap(replay, playDemo);
      if (tutorial && !canReplay) playDemo();
      else showGuides();
    }

    function destroy() {
      finished = true;
      clearPlayback();
      listeners?.abort();
      stage.replaceChildren();
      stage.style.background = background;
      cells = guides = replay = banana = monkey = listeners = null;
    }

    return { startRound, destroy };
  }
};
