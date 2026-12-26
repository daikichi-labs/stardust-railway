ハムスターエンジン 1.2
engine フォルダを丸ごと配置し、サーバー経由で使います。見本は同梱の index.html。
ステージには position:relative と幅・高さを指定します。
<script type="module">
import {Ham} from './engine/ham.js'
const h=Ham.create({stage:document.querySelector('#stage'),skin:'kin',x:30,y:80,size:26,speed:1,auto:false})
await h.ready
if(await h.walkTo(72,85)) await h.play('groom')
</script>
座標と体格はパーセント。左右反転は移動時に自動。速さと体格は setSpeed / setSize で調整。
skin は kin（キンクマ）、nana（ナナ）、roku（ロク）、nine（シロ）。
使用できる動作IDは各個体の keys 配列。新しい指示で中断された動作、未対応の動作は false を返します。
setAuto(true) で待機動作。onAction に動作ID、onTouch にタップ通知。終了時は destroy()。

1.1 では h.state から skin, x, y, size, speed, auto, direction, action の写しを取得できます。
h.face(-1) で左、h.face(1) で右を向きます。移動時は進行方向が優先されます。

1.2 の個体調整例
const c = Ham.create({stage,skin:'nine',tune:{stride:.145,speed:.054,breath:4200,lift:.22,delay:210,rest:.36}})
stride は1コマあたりの体格比、speed は横幅百分率/ms、breath は呼吸周期ms、lift は歩行の上下幅（画像高さの%）、delay は反応の回転開始までのms、rest は待機選択時の休息確率。delay、rest は仲間用。標準値は Ham.profile('nine') で参照。speed 引数は全動作の倍率です。
通常の組み込みに director.js と engine/baseline.js は不要です。監修室では旧版との比較にのみ読み込みます。
