# c91「ねこの ひなた」検証トレース

- 本体：`games/c91/index.html`（単一HTML・Three.js r170 を importmap で読み込み・`</html>` で終了）
- 核：`games/c91/CORE.md`（依頼時の核を改変なしで転記）
- 検証方法：Playwright + Chromium（ヘッドレス・SwiftShader のソフトウェア描画）で実際にマウスのドラッグ／タップを送り、ゲーム内の状態ログ `window.__c91.G.log` を回収した。
  - 描画が毎秒6〜8コマと遅いため、検証時だけ URL に `?fast` を付けて1コマの時間上限を 1/20秒 → 0.15秒に広げている（進行の判定式は同じ。実機では使わない）。
  - 状態遷移ログは 600×420（縦横比 1.43 = iPad Pro 11インチ 2020 と同じ）で取得し、見た目は 1194×834（11インチ）と 1366×1024（12.9インチ）で確認した。

---

## 1. 核 → 実装の対応

| 核の要素 | 実装（数値指定） | 場所 |
|---|---|---|
| 1画面・猫1匹・日なた全4枚 | 1枚の透視投影シーン。日なた4枚＝ベランダ 1.6×1.0m／洗濯物 1.4×1.2m（シーツに縦に貼り付き）／芝生 2.8×2.0m／プール 2.0×1.4m、厚さ5cm | `index.html:39-48` |
| 掴み判定は広い・必ずペリッと剥がれる | 指を8px動かした時点で、指を置いた座標にいちばん近い「まだ貼り付いている1枚」を選ぶ（距離の上限なし＝どこを触っても必ず1枚剥がれる）。0.28秒で端から筒状にめくれ、指に追従 | `pickPatch` `index.html:761`、`deform` `index.html:533` |
| 猫へのドロップ判定は広い | 家の左端よりさらに画面幅8%左から廊下の仕切りまで＝画面幅の約44%・縦は全域 | `zones` `index.html:771` |
| 剥がした場所に明かりが点く | 4か所それぞれに明かり（ベランダの窓と壁灯・物干しの街灯・公園の街灯・プールの水中灯）。日なたが場所を離れた瞬間に点灯 | `spotLamp` `index.html:295`、`updateLights` `index.html:1079` |
| 昼 → 夕方 → 宵 → 真夜中へ4段階で暗転 | 家に入った昼1枚ごとに1段（0昼→1夕方→2宵→3夜→4真夜中）。空・太陽・月・星・街の窓（しきい値1〜4）・街灯が段ごとに変わる。月は眠そうな笑顔、窓は暖色で怖さなし | `PHASES` `index.html:452` |
| 窓辺に1枚ずつ重なり、寝床だけ眩しく膨れる | 重なった昼1枚＝1.9×1.0m×厚さ16cm、1枚ごとに7%拡大。窓辺の明るさ 0→7→14→22→32cd、「凝縮された昼」の泡の半径 0→0.95→1.3→1.65→2.05m。2枚目で泡の中に小さな太陽、3枚目で小さな雲 | `LAYER` `PILE_LIGHT` `HALO_R` `index.html:52-64` |
| 4枚目で完成 → 1.5秒の静止 | 4枚目が着地した瞬間に暗転を4.0、泡を2.05mに確定させてから `CORE_FREEZE`。静止中は世界時計・カメラ・猫の呼吸・光の脈動をすべて止める | `index.html:966-981` |
| 汗を拭って立ち、廊下の日陰へ歩き去って丸まる | 立つ（汗が出る）→前足で額を拭う（汗が飛ぶ）→集めた昼の山から床へ飛び降りる→戸口で廊下を確かめる→右端の薄暗い廊下の奥（天井で影になる場所）で丸まる。泡は空になった窓辺に残る | `updateCat` `index.html:1126-1230` |

## 2. 絶対条件

| 条件 | 対応 |
|---|---|
| (1) グロテスクなし | 猫はまるい形状と閉じた目・頬の赤み。汗は水色の涙形。落ちた日なたは「ぺたん」と潰れるだけ |
| (2) 寄生虫なし | 該当する造形・表現なし |
| (3) 文字に頼らない | 画面に DOM の文字要素は一切なし（canvas のみ）。遊び方は「日なたがキラキラ光る」「放置3.5秒で光の粒が日なたから猫へ流れる」「猫ゾーンの上では寝床が光る／落ちる場所には影の輪が出る」で示す。結末後は月（昼の結末では太陽）がふくらんで脈打ち、タップでやり直し |
| (4) タップとドラッグのみ | pointer イベントのみ使用。ドラッグ＝日なたを運ぶ／結末後は視点を回す。タップ＝猫が鳴く・日なたの端がめくれる・貼り付いた日なたが震える・空をタップでやり直し。横画角を64°に固定し、11インチ（1.43）と12.9インチ（4:3）で同じ横配置 |

## 3. 実装の必須要件

- **段階3つ以上**：街の暗転 5状態（昼・夕方・宵・夜・真夜中）／ゲーム進行 `PLAY → CORE_FREEZE / HOT_PAUSE / DROP_PEEK → CAT_SEQ → END_*`／猫 `SLEEP → RISE → WIPE → HOP → WALK → CURL / RECOIL → SPRAWL`。
- **溜まるもの2種類以上**：①窓辺の昼の層（0〜4枚・泡の半径・窓辺の明るさ）②街の闇と明かり（暗転段階・点いた明かり0〜4か所・点いた窓）③猫の暑さ heat（平たくなる・3枚目から汗）。結末次第で ④廊下の昼（0〜4）⑤道に貼り付いた昼（0〜4）も溜まる。
- **物量の数値指定**：上表の寸法・個数に加え、家 6.6×4.3m・廊下幅1.9m・窓辺のベンチ 3.2×1.3m・高さ73cm、猫の体長約1.8m・歩く速さ1.25m/s、運ぶ高さ2.4m（カメラから7.5〜34m）、静止1.5秒、日陰が無い場合の一拍0.6秒。
- **連鎖と蓄積の明示**：下の第5節「連鎖」とログの `chain1 / chain2 / chain3`。

## 4. 3D必須

- `THREE.PerspectiveCamera`（横画角64°固定）`index.html:83`。地面・家・木・プール・物干し・日なた・猫はすべて Box / Cylinder / Sphere / Capsule / Cone / Torus / Lathe / Extrude の実メッシュ。スプライト・ビルボード・画像の貼り絵は不使用（キャンバステクスチャは床板・芝・毛並みの模様のみ）。
- 日なたは分割した直方体の頂点を毎フレーム変形（ペリッとめくれる筒・はためき・重なったときのふくらみ・水面の揺れ・着地の潰れ）。
- カメラが実際に動く：ドラッグ中は運んでいる日なたへ7%追従、結末では猫を追ってズーム（0.92倍）、結末後のドラッグで左右±0.5rad・上下に回転。日なたは遠い街（奥行き約20〜30m）から手前の窓辺（約12m）へ運ばれて実際に大きくなり、猫は3D空間を床→戸口→廊下へ歩く。
- PBR（MeshStandard / MeshPhysical）、PMREM の環境光、半球光、平行光の影（PCFSoft 2048）、ACESFilmic トーンマッピング。

## 5. インタラクティブ完了条件

### 5-1 入力変数を条件式で直接評価

| 入力変数 | 評価する式 | 場所 |
|---|---|---|
| 指を置いた座標 (x0, y0) | `argmin_i |screen(日なた_i) − (x0,y0)|`（ON_SPOT のみ）→ 剥がす1枚 | `pickPatch` |
| 指を離した横位置 u = clientX / 画面幅 | `u ≥ uHall → ST_HALL`、`u ≥ uCat → ST_STACK`、それ以外 `ST_FALL` | `classifyRelease` `index.html:777` |
| 指を離した座標の真下 | 落下時は真下へレイを飛ばし、当たった面（道・屋根・水面・芝）に法線をそろえて貼り付く | `landingPoint` `index.html:809` |
| タップ座標 | 結末後：`y < 画面高×0.16` または太陽／月の投影円の内側 → やり直し。猫の投影点から85px以内 → 鳴く。日なたにレイが当たる → めくれる／震える | `onTap` `index.html:915` |
| ドラッグ量 (dx, dy) | 剥がす日なたが無いとき・結末後：カメラの yaw/pitch に加算（±0.5rad／−0.12〜0.22rad で制限） | `onDragMove` `index.html:869` |

uCat・uHall は「家の左端」「廊下の仕切り」を現在のカメラで投影した値。静止カメラでは **uCat = 0.446、uHall = 0.883**（1194×834 と 1366×1024 で同値）。ドラッグ中はカメラが追従するので uCat 0.42〜0.47、uHall 0.83〜0.91 の範囲で動く（ログの各 release 行に実値を記録）。

### 5-2 入力値だけで分かれる排他的な到達状態（3種）

全4枚が落ち着いた時点で、家に入った昼 `heat = pile + hall` と道に落ちた数 `road` を判定する。

| 到達状態ID | 条件 | 種別 | 表示要素の構成 | 要素のステータス | 次に実行可能な操作 |
|---|---|---|---|---|---|
| `END_SHADE` | road = 0 かつ pile = 4 | **目標成立**（昼を集め尽くした） | 窓辺に昼4層＋半径2.05mの泡（小さな太陽と雲）、街は真夜中・明かり4か所、猫は右端の廊下の日陰で丸まる | 4枚 STACKED、猫 CURL_DONE（廊下）、廊下は日陰のまま | 猫タップ（しっぽ）・月／空タップでやり直し・ドラッグで視点 |
| `END_DROP` | road > 0（または heat < 4） | **目標不成立：落下**（自動補正なし） | 道・屋根・水面に昼が貼り付いて光る。家に入った昼が少ないぶん街は暗くならない（4枚とも落ちれば昼のまま、太陽が見える）。猫は落ちた昼をちらっと見て窓辺で眠り続ける | 落ちた日なたは FALLEN で二度と剥がれない（戻す処理なし）、猫 SLEEP（窓辺） | 貼り付いた昼をタップ（震えるだけ）・太陽／空タップでやり直し・ドラッグで視点 |
| `END_NOSHADE` | road = 0 かつ heat ≥ 4 かつ hall > 0 | **目標不成立：制約違反**（日陰を昼で埋めた） | 廊下が昼で明るく埋まる、窓辺の層は hall の分だけ少ない、街は真夜中。猫は戸口で飛びのき、部屋の真ん中のラグでへたり込み汗をかき続ける | 廊下に IN_HALL、猫 SPRAWL_DONE（部屋）、日陰が存在しない | 猫タップ・月／空タップでやり直し・ドラッグで視点 |

### 5-3 状態伝播（2段階以上）

```
入力 u（指を離した横位置）
  → 要素A 日なた：HELD → STACKED / IN_HALL / FALLEN                 （classifyRelease）
  → chain1：家の昼 heat = pile + hall を更新 → 街の暗転目標 = heat、剥がした場所の明かり B が点灯
  → chain2：全4枚が落ち着いたら 猫 C が heat と road を判定
            heat ≥ 4 かつ road = 0 → 立ち上がる（pile = 4 なら 1.5秒静止のあと） / それ以外 → 眠り続ける（END_DROP）
  → chain3：猫が戸口に着いた時点で 廊下 D の状態（IN_HALL の有無）を参照
            日陰あり → 廊下の奥で丸まる（END_SHADE） / 日陰なし → 飛びのいてへたり込む（END_NOSHADE）
```

猫の歩行は「目標点までの距離 < 4cm」で次の判定へ進む状態駆動で、固定時間の再生ではない。

### 5-4 3つの具体的入力値 → 3つの到達状態（実測）

指を置く座標は毎回「その日なたの画面座標」、指を離す位置は 4枚とも同じ u（v = 0.5）。

| 具体的入力値 | 発火条件式 | 1枚ごとの到達 | 到達状態ID | 発生する構造変化 |
|---|---|---|---|---|
| u = 0.20（最小側） | 0.20 < uCat（実測 0.469） | ST_FALL ×4 | `END_DROP` | 4枚が道に重なって貼り付く（FALLEN）。heat = 0 のため街は昼のまま、明かりだけ4か所点く。猫は窓辺で眠り続ける |
| u = 0.65（中央） | uCat 0.437 ≤ 0.65 < uHall 0.854 | ST_STACK ×4 | `END_SHADE` | 窓辺に4層・泡2.05m・街は真夜中 → 1.5秒静止 → 猫が廊下の日陰へ |
| u = 0.95（最大側） | 0.95 ≥ uHall（実測 0.833） | ST_HALL ×4 | `END_NOSHADE` | 廊下が昼で埋まる（IN_HALL ×4）、heat = 4 で猫が立つが戸口で hallLit = true → へたり込む |

コード内の検証用アサーション `selfTest()`（`index.html:1307`）でも同じ3件（と混在 `(3,0,1)→END_DROP`・`(3,1,0)→END_NOSHADE`・`(4,0,0)→END_SHADE`）を `console.assert` で確認しており、読み込み時に毎回実行される。3回の実行とも `ok: true`、ページエラー・アサーション失敗なし。

---

## 6. 実測ログ（`window.__c91.G.log` から抜粋、sec はその状態にいたゲーム内秒）

### (2) u = 0.65 → END_SHADE（目標成立・核の瞬間）

```
peel balcony (x0=229,y0=165) → release u=0.650 uCat=0.437 uHall=0.854 → ST_STACK → chain1 pile=1 heat=1 → settle STACKED dest=0
peel laundry (x0=136,y0=185) → release u=0.650 → ST_STACK → chain1 pile=2 heat=2 → settle STACKED dest=1
peel lawn    (x0=49, y0=201) → release u=0.650 → ST_STACK → chain1 pile=3 heat=3 → settle STACKED dest=2
peel pool    (x0=66, y0=359) → release u=0.650 → ST_STACK → chain1 pile=4 heat=4 → settle STACKED dest=3
chain2 heat=4 pile=4 hall=0 road=0 predicted=END_SHADE
mode PLAY → CORE_FREEZE
  FREEZE_A {phase:4, bubbleR:2.05, lamps:[1,1,1,1], cat:[2.70,2.07,1.68], catMode:SLEEP}
  FREEZE_B {phase:4, bubbleR:2.05, lamps:[1,1,1,1], cat:[2.70,2.07,1.68], catMode:SLEEP}   ← 静止中は何も動かない
mode CORE_FREEZE → CAT_SEQ (sec 1.65)
cat RISE heat=4 → WIPE → HOP → WALK to DOOR
chain3 at=DOOR hallLit=false
cat CURL at=HALL_SHADE
mode CAT_SEQ → END_SHADE (sec 7.35)
最終：pile=4 hall=0 road=0、4枚 STACKED、猫 CURL_DONE
空をタップ → RESET → PLAY、4枚とも ON_SPOT に戻る
```

静止が 1.65秒と記録されているのは、検証時の1コマが最大0.15秒のため最後のコマで超過した分（判定は `G.t ≥ 1.5`）。実機の毎秒60コマでは 1.5秒＋最大1コマ（約0.017秒）。

### (1) u = 0.20 → END_DROP（目標不成立・落下）

```
peel balcony → release u=0.200 uCat=0.469 uHall=0.905 → ST_FALL → chain1 road=1 heat=0 → settle FALLEN dest=0
peel laundry → release u=0.200 → ST_FALL → chain1 road=2 heat=0 → settle FALLEN dest=1
peel lawn    → release u=0.200 → ST_FALL → chain1 road=3 heat=0 → settle FALLEN dest=2
peel pool    → release u=0.200 → ST_FALL → chain1 road=4 heat=0 → settle FALLEN dest=3
chain2 heat=0 pile=0 hall=0 road=4 predicted=END_DROP
mode PLAY → DROP_PEEK → cat SLEEP(stay) → END_DROP (sec 2.55)
最終：pile=0 hall=0 road=4、4枚 FALLEN、猫 SLEEP（窓辺）
空（太陽）をタップ → RESET → PLAY、4枚とも ON_SPOT に戻る
```

### (3) u = 0.95 → END_NOSHADE（目標不成立・制約違反）

```
peel balcony → release u=0.950 uCat=0.422 uHall=0.833 → ST_HALL → chain1 hall=1 heat=1 → settle IN_HALL dest=0
peel laundry → release u=0.950 → ST_HALL → chain1 hall=2 heat=2 → settle IN_HALL dest=1
peel lawn    → release u=0.950 → ST_HALL → chain1 hall=3 heat=3 → settle IN_HALL dest=2
peel pool    → release u=0.950 → ST_HALL → chain1 hall=4 heat=4 → settle IN_HALL dest=3
chain2 heat=4 pile=0 hall=4 road=0 predicted=END_NOSHADE
mode PLAY → HOT_PAUSE → CAT_SEQ (sec 0.60)
cat RISE heat=4 → WIPE → HOP → WALK to DOOR
chain3 at=DOOR hallLit=true
cat SPRAWL
mode CAT_SEQ → END_NOSHADE (sec 5.85)
最終：pile=0 hall=4 road=0、4枚 IN_HALL、猫 SPRAWL_DONE（部屋の真ん中）
空をタップ → RESET → PLAY、4枚とも ON_SPOT に戻る
```

## 7. 自己監査

- 開発中の動作確認（スクリプトで実際に操作して画面を確認）で見つけて直した重大な点：
  - 猫ゾーン・廊下の上で、運んでいる日なたが家の壁の裏に隠れて見えなかった → 家の上では開いた正面の手前に浮かせる。
  - 結末後に月が画面外に出てタップできず、やり直せなかった → 月の通り道を画面内に下げ、空の帯（画面上端16%）のタップでもやり直せるようにした。
  - 4枚目の着地直後、泡と窓辺の明るさが拡大途中のまま静止していた → 静止に入る瞬間に最終値（泡2.05m・32cd・猫の高さ）を確定させる。
- 納品前の自己レビューは1回のみ：最終ファイルの読み込み（ページエラーなし）・`selfTest()` 全件 ok・3つの入力値で3つの結末に届くこと・核の瞬間が欠けていないこと・空タップでやり直せることを確認。このレビューでの追加修正はなし。
- 点数を上げるための微修正の反復はしていない。
- 実機（iPad Pro 2020）での描画速度は未計測。ヘッドレス環境では GPU が無いため毎秒6〜8コマだった。
