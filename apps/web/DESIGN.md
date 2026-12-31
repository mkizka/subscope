---
version: alpha
name: Subscope
description: 藍の枠の中に白い画面を置く、角ゴシックのBluesky互換クライアント
colors:
  frame: "#0d3d55"
  frame-2: "#1a5470"
  on-frame: "#fff"
  on-frame-muted: "#a5c3d1"
  sky: "#a9d6ee"
  on-sky: "#0d3d55"
  scope: "#1f6584"
  surface: "#fff"
  surface-2: "#edf4f7"
  groove: "#e4eef2"
  line: "#dce7ec"
  ink: "#17191c"
  muted: "#5c666c"
  brand: "#155e80"
  on-brand: "#fff"
  danger: "#c62828"
  warning: "#8a5300"
  warning-surface: "#fff3d6"
  repost: "#1b7a50"
typography:
  hero:
    fontFamily: Noto Sans JP
    fontSize: 26px
    fontWeight: 700
    lineHeight: 1.3
  display:
    fontFamily: Noto Sans JP
    fontSize: 22px
    fontWeight: 700
    lineHeight: 1.3
  title:
    fontFamily: Noto Sans JP
    fontSize: 19px
    fontWeight: 700
    lineHeight: 1.4
  heading:
    fontFamily: Noto Sans JP
    fontSize: 17px
    fontWeight: 700
    lineHeight: 1.4
  body-lg:
    fontFamily: Noto Sans JP
    fontSize: 17px
    fontWeight: 400
    lineHeight: 1.7
  body:
    fontFamily: Noto Sans JP
    fontSize: 15px
    fontWeight: 400
    lineHeight: 1.7
  input:
    fontFamily: Noto Sans JP
    fontSize: 16px
    fontWeight: 400
    lineHeight: 1.7
  label:
    fontFamily: Noto Sans JP
    fontSize: 13px
    fontWeight: 400
    lineHeight: 1.4
  caption:
    fontFamily: Noto Sans JP
    fontSize: 11px
    fontWeight: 400
    lineHeight: 1.4
rounded:
  avatar: 30%
  xl: 12px
  2xl: 16px
  3xl: 24px
  full: 9999px
spacing:
  "1": 4px
  "2": 8px
  "3": 12px
  "4": 16px
  "6": 24px
  "8": 32px
components:
  button-primary:
    backgroundColor: "{colors.brand}"
    textColor: "{colors.on-brand}"
    typography: "{typography.label}"
    rounded: "{rounded.full}"
    height: 40px
    padding: 16px
  button-secondary:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    typography: "{typography.label}"
    rounded: "{rounded.full}"
    height: 40px
    padding: 16px
  button-secondary-hover:
    backgroundColor: "{colors.surface-2}"
  button-ghost:
    rounded: "{rounded.full}"
    size: 40px
  button-sky:
    backgroundColor: "{colors.sky}"
    textColor: "{colors.on-sky}"
    typography: "{typography.label}"
    rounded: "{rounded.full}"
    height: 48px
    padding: 24px
  button-danger:
    backgroundColor: "{colors.danger}"
    textColor: "{colors.on-brand}"
    typography: "{typography.label}"
    rounded: "{rounded.full}"
    height: 40px
    padding: 16px
  input:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    typography: "{typography.input}"
    rounded: "{rounded.full}"
    height: 40px
    padding: 16px
  list-item:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    typography: "{typography.body}"
    padding: 16px
  list-item-hover:
    backgroundColor: "{colors.surface-2}"
  list-item-unread:
    backgroundColor: "{colors.surface-2}"
  tab:
    textColor: "{colors.muted}"
    typography: "{typography.label}"
    rounded: "{rounded.full}"
    height: 40px
  tab-selected:
    backgroundColor: "{colors.brand}"
    textColor: "{colors.on-brand}"
  nav-item:
    textColor: "{colors.on-frame}"
    typography: "{typography.body}"
    rounded: "{rounded.full}"
    height: 48px
    padding: 16px
  nav-item-selected:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.brand}"
  badge:
    backgroundColor: "{colors.brand}"
    textColor: "{colors.on-brand}"
    typography: "{typography.caption}"
    rounded: "{rounded.full}"
    padding: 0 8px
  badge-neutral:
    backgroundColor: "{colors.surface-2}"
    textColor: "{colors.muted}"
    typography: "{typography.caption}"
    rounded: "{rounded.full}"
    padding: 0 8px
  dialog:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.3xl}"
    padding: 24px
    width: 512px
  menu:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    typography: "{typography.label}"
    rounded: "{rounded.xl}"
  avatar:
    backgroundColor: "{colors.surface-2}"
    rounded: "{rounded.avatar}"
    size: 40px
---

# Subscope Design System

apps/web の画面はすべてこのファイルに従い、Tailwind CSS だけで書く。UIライブラリは使わない。前半のYAMLは [DESIGN.md形式](https://github.com/google-labs-code/design.md) のデザイントークンで、`app/app.css` の `@theme` と同じ値を持つ。値を変えるときは両方を同時に変える。

## Overview

Blueskyが使えなくなったときに、同じ会話をそのまま続けられる場所。画面の構成はBluesky公式クライアントに寄せて覚え直しをなくし、色・フォント・ロゴは公式と全く違うものにしてクローンではないと分かるようにする。

- 雰囲気: やわらかく落ち着いた、読むことに集中できる画面。飾りは少なく、情報は詰めすぎない
- 色: 画面の外側を藍の枠で囲み、読む場所は白い面にする。枠の上の大事な操作は水色、面の上の大事な操作は藍色にする
- 形: 角は丸い。押せるものは丸、箱は12〜24pxの角丸、アイコンは角丸四角
- 奥行き: 影ではなく枠と面の色の差で区切り、一覧の行は線で区切る
- ロゴ: 曲がった潜望鏡。本体は藍色（ライト `#155E80`、ダーク `#3F88AA`）、レンズ枠と継ぎ手、根元の水面の波線は水色 `#83B9D6`、レンズに白い反射。`public/favicon.svg` をfaviconとREADMEで共有し、PWA・通知のPNGはライト配色で固定する。絵の重心をキャンバスの中央に置く。枠の上では潜望鏡の絵（`Periscope`）を使う

## Colors

色は下のトークンだけを使う。Tailwind標準の色（`gray-500`、`red-600`、`white`、`black` など）は使わない。例外はダイアログとスマホのメニューの暗幕の `bg-black/40` だけ。

ライト・ダークはOSの設定（`prefers-color-scheme`）で切り替え、トークンの値だけを差し替える。YAMLの値はライトのもので、ダークの値は次の表のとおり。

| トークン          | 使う場所                                                                   | ライト    | ダーク    |
| ----------------- | -------------------------------------------------------------------------- | --------- | --------- |
| `frame`           | 画面の外側、スマホのヘッダー                                               | `#0D3D55` | `#0B3042` |
| `frame-2`         | 枠の上の溝・ホバー                                                         | `#1A5470` | `#174559` |
| `on-frame`        | 枠の上の文字                                                               | `#FFFFFF` | 同じ      |
| `on-frame-muted`  | 枠の上の補足                                                               | `#A5C3D1` | 同じ      |
| `sky`             | 枠の上の主ボタン・選択中のタブ・リンク、下タブの未読数                     | `#A9D6EE` | 同じ      |
| `on-sky`          | `sky` の上の文字                                                           | `#0D3D55` | 同じ      |
| `scope`           | 潜望鏡の絵の本体                                                           | `#1F6584` | 同じ      |
| `surface`         | 画面・ダイアログ・メニューの背景                                           | `#FFFFFF` | `#10171C` |
| `surface-2`       | ホバー、未読の通知、引用・リンクの埋め込み、スケルトン                     | `#EDF4F7` | `#1A252C` |
| `groove`          | タブの溝、アイコンや画像の読み込み前                                       | `#E4EEF2` | `#1F2B33` |
| `line`            | 区切り線、入力欄・枠ボタンの枠                                             | `#DCE7EC` | `#2B373F` |
| `ink`             | 本文、名前、見出し                                                         | `#17191C` | `#ECEEF0` |
| `muted`           | ハンドル、日時、件数、説明文、選ばれていないタブ                           | `#5C666C` | `#A3ADB3` |
| `brand`           | 面の上の主ボタン・選択中のタブ・リンク・いいね済み・フォーカス             | `#155E80` | `#A9D6EE` |
| `on-brand`        | `brand` と `danger` の上の文字                                             | `#FFFFFF` | `#0D3D55` |
| `danger`          | 削除・サーバー登録の停止など取り消せない操作、エラーの文字、満員の注意書き | `#C62828` | `#EF6B6B` |
| `warning`         | 注意が要る注意書きのアイコン                                               | `#8A5300` | `#F0B95A` |
| `warning-surface` | 注意が要る注意書きの背景                                                   | `#FFF3D6` | `#33290F` |
| `repost`          | 通知のリポストのアイコン（いいねの `brand` と見分ける）                    | `#1B7A50` | `#5FD19B` |

- 主ボタンの色（面では `brand`、枠では `sky`）は1つの領域で一番大事な操作1つにだけ使う
- 文字色は、面の上では `ink`・`muted`・`brand`・`danger`、枠の上では `on-frame`・`on-frame-muted`・`sky` だけ

## Typography

フォントはNoto Sans JPだけを使い(`@fontsource/noto-sans-jp` をunicode-rangeの分割済みで配信し、使う文字のぶんだけ読み込む)、太さは400と700の2つだけにする。文字の大きさは下の9種類を `text-{名前}` のクラスで指定する。大きさ・行の高さ・太さが一度に決まるので、`font-bold` や `leading-*` を重ねない。

| 名前      | 大きさ           | 太さ | 行の高さ | 使う場所                                                                       |
| --------- | ---------------- | ---- | -------- | ------------------------------------------------------------------------------ |
| `hero`    | 26px（PCは38px） | 700  | 1.3      | 未ログインのトップのサービス名                                                 |
| `display` | 22px（PCは26px） | 700  | 1.3      | プロフィールの表示名                                                           |
| `title`   | 19px             | 700  | 1.4      | ページの見出し                                                                 |
| `heading` | 17px             | 700  | 1.4      | セクション・ダイアログの見出し                                                 |
| `body-lg` | 17px（PCは19px） | 400  | 1.7      | スレッドで選んだ投稿の本文                                                     |
| `body`    | 15px             | 400  | 1.7      | 投稿本文、自己紹介、人やリストの名前、ナビ、スマホのメニュー                   |
| `input`   | 16px             | 400  | 1.7      | 入力欄                                                                         |
| `label`   | 13px             | 400  | 1.4      | ハンドル・日時・件数、一覧の説明文、埋め込みの中身、ボタン、タブ、PCのメニュー |
| `caption` | 11px             | 400  | 1.4      | バッジ、「○○さんがリポスト」などの注記、動画の再生時間                         |

役割ごとの使い分け

| 役割             | 指定          | 色      | 使う場所                                                           |
| ---------------- | ------------- | ------- | ------------------------------------------------------------------ |
| 読む文章         | `body`        | `ink`   | 投稿本文（タイムライン・返信・検索・プロフィールの投稿）、自己紹介 |
| 人やリストの名前 | `body` + 太字 | `ink`   | 投稿者名、ユーザー・リスト一覧、通知、設定、管理画面               |
| 補足             | `label`       | `muted` | ハンドル、日時、件数、一覧の説明文、通知で引用する投稿             |
| 埋め込みの中身   | `label`       | `ink`   | 引用投稿・リンクカード・引用フィードの本文と名前                   |

- 例外として、名前、主ボタン、選択中のタブとナビだけは `font-bold` を足してよい
- モバイルとPCで大きさを変えるのは `hero`・`display`・`body-lg` だけ
- 文字を持つ要素には必ず上のどれかを付ける（親から何も継がないとブラウザ標準の16px・行間1.5になる）
- 入力欄はiOSで拡大されないよう `input` にする
- 長いURLや英単語で崩れないよう、投稿本文には `wrap-break-word whitespace-pre-wrap` を付ける

## Layout

PCは2カラム、スマホは1カラムにする。切り替えは `lg`（1024px）だけを使い、ほかのブレークポイントは使わない。

- PC: 左にナビ（幅240px）、右に選んだ画面を1つ（最大幅 `max-w-main` = 720px）。2つをまとめて画面の左右中央に置く。選んだ画面は上の角を丸めた白い面にし、上に枠を24px残す
- スマホ: 上に見出し（左端は戻るボタンか、メニューを開く自分のアイコン）、下に浮いた白く丸いタブ（ホーム・検索・新規投稿・通知・プロフィール）。白い面の上の角を丸める。見出しと下のタブは余白をそろえ、左右16px、中身の上下8pxにする。中身は見出しが32px、下のタブが40pxで、全体は48pxと56px。見出しの中身は、押せる範囲だけ上下の余白まで広げる
- 投稿のページ: スマホでは下タブを出さない。投稿ボタンは見出しの右に置く
- 未ログインのトップ: PCは左にサービス名・説明・ボタン・潜望鏡、右に投稿。スマホは上にサービス名・説明、下にボタン
- 画面の見出しは `PageHeader` で上に固定する。スマホでは枠の色、PCでは面の色にし、スマホではどの画面でも下へのスクロールで隠す
- 情報が少なくて空いた場所は、埋めるための文章を足さず、配置で詰める

余白は4pxを1単位とし、`1`・`2`・`3`・`4`・`5`・`6`・`8`（4〜32px）の段階だけを使う。よく使う組み合わせは次のとおり。

| 場所                             | 余白                                                                 |
| -------------------------------- | -------------------------------------------------------------------- |
| スマホの見出しと中身の間         | `mb-2`。行の上の余白16pxと合わせて24pxにする。プロフィールは付けない |
| 一覧の行（投稿・ユーザー・通知） | `px-4 py-4`、PCは `px-6`                                             |
| アバターと本文の間               | `gap-3`                                                              |
| 行の中の要素どうし               | `gap-2`                                                              |
| 投稿のアクションどうし           | 左に寄せて `gap-2`（1つの幅は72px以上）                              |
| セクション・ダイアログの内側     | `p-6`                                                                |
| セクションどうし                 | `gap-6`                                                              |

背景色のある行やバナーが見出しのすぐ下に来るなら、`fill-header-gap` で見出しとの余白にも背景色を付ける。

## Elevation & Depth

影は使わず、平らな画面にする。重なりや区切りは次の方法で表す。

- 一覧の行やセクションは `border-b border-line` の1pxの線で区切る。カードで囲まない。例外はログイン画面とエラー画面で、枠の上に白い箱を1つ置く
- ホバーと選択は背景を `surface-2` にする
- 画面の上に浮くもの（PCのメニュー、スマホの下タブ）だけ `shadow-lg` を付ける
- ダイアログとスマホのメニューは影ではなく暗幕（`backdrop:bg-black/40`）で浮かせる

### 重なり順

重なり順は `app.css` の名前付きutility（`z-raised` など）で決める。`relative` や `absolute` だけの要素（投稿、埋め込み、アバター）はz指定をしない。同じ層の中は並び順で決まる。下から順に次のとおり。

| 層           | 値  | 使うもの                                                     |
| ------------ | --- | ------------------------------------------------------------ |
| （指定なし） | -   | 投稿、埋め込み、その他の通常の要素                           |
| `z-raised`   | 10  | 本文の上に浮かせる表示（「更新中」のピル、上に固定するタブ） |
| `z-sticky`   | 20  | 上に固定する見出し（`sticky`）。角の丸みをタブの手前に出す   |
| `z-nav`      | 30  | 画面に固定するスマホの下タブ（`fixed`）                      |
| `z-dropdown` | 40  | 検索候補・検索履歴                                           |
| `z-overlay`  | 50  | スプラッシュ、画面上部のプログレスバー、ドロワー             |

ダイアログ（`<dialog>` の `showModal`）とメニュー（`popover`）はブラウザの最前面レイヤーに出るため、z指定をしない。ドロワーだけは、閉じる動きの間に最前面レイヤーから外れるブラウザ（SafariとFirefox）があるため `z-overlay` を付ける。`sticky` と `fixed` の要素には必ず対応する層を付ける。

## Shapes

角丸は5種類だけにする。

- `rounded-full`: 押せる部品（ボタン、1行の入力欄、検索欄、タブ、ナビの項目、バッジ）
- `rounded-avatar`（30%）: アカウントのアイコン
- `rounded-xl`（12px）: 小さい箱（PCのメニュー、検索候補、複数行の入力欄）
- `rounded-2xl`（16px）: 投稿の中の箱（画像、動画、引用・リンクの埋め込み）、スマホで選んだ画面の上の角
- `rounded-3xl`（24px）: 大きな面（PCで選んだ画面の上の角、ダイアログ、スマホのメニューの上の角、ログイン画面の箱）

線はすべて1pxの `border-line`。選択中の印に下線は使わず、背景の色で示す。

## Components

繰り返し使う部品は `app/components/ui/` にReactコンポーネントとして置き、画面ではそれを使う。同じ見た目をその場のクラスで作り直さない。2つ以上のfeatureで使うものだけを `components/ui/` に置き、1つのfeatureでしか使わないものは `features/{feature}/` に置く。部品を足したら下の一覧に追記する。

### 状態

すべての部品で次の表し方をそろえる。

- ホバー: 背景のない部品は `hover:bg-surface-2`、枠と面の両方に置く部品は `hover:bg-current/10`、塗りの部品は `hover:opacity-90`
- フォーカス: `app.css` で全要素の `:focus-visible` に `brand` の2pxの輪郭線を付けている。各部品では指定せず、`outline-none` で消さない
- 無効: `disabled:opacity-50 disabled:cursor-not-allowed`
- 送信中: ボタンを無効にし、ラベルの前に lucide の `LoaderCircle` を `animate-spin` で出す
- エラー: 入力欄の枠を `border-danger` にし、下に `text-label text-danger` で理由を出す
- 読み込み中: 画面や一覧の初回読み込みは `Skeleton` で行の形を先に出し、読み込み後に位置がずれないようにする。スピナーは形のない待ち時間（続きの追加読み込み、ボタンの送信中、バックフィルの進行中）だけに使う。ページ遷移中は画面上部のプログレスバーを使う。例外として、ログイン後の最初の表示だけは、自分の情報（`/api/me`）が届くまで全画面のスプラッシュを出し、準備ができたら300msのフェードで消す（メニューの項目やアバターが後から現れてレイアウトが動くのを防ぐため）。`prefers-reduced-motion` のときはフェードせずに消す
- 空の一覧: `py-8 text-center text-label text-muted` で1文を出す

### 動き

動きは控えめにし、次のものだけにする。どれも `prefers-reduced-motion` のときは動かさない。

| 動き                       | 使う場所                       | 長さ   |
| -------------------------- | ------------------------------ | ------ |
| はねる（`animate-pop`）    | いいねを付けたときのアイコン   | 0.25秒 |
| 滑る                       | 選択中のタブの背景             | 0.2秒  |
| 現れる（`animate-appear`） | 届いた投稿                     | 0.2秒  |
| 縮む（`press`）            | ボタンを押している間           | 0.1秒  |
| 開く（`pop-in`）           | PCのメニューとダイアログ       | 0.15秒 |
| 横から出る（`slide-in`）   | ドロワーを開閉するとき         | 0.3秒  |
| 下から出る（`sheet-in`）   | スマホのメニューを開閉するとき | 0.3秒  |
| 上がる（`animate-rise`）   | 未ログインのトップの潜望鏡     | 0.6秒  |
| 広がる・縮む               | スレッドを開くときと戻るとき   | 0.32秒 |
| フェード                   | ほかの画面への移動             | 0.15秒 |

メニューと吹き出しは、`transform-origin` を開いたボタンに近い角にして、ボタン側から広げる。

これとは別に、待ち時間を示すスピナー、プログレスバー（`animate-progress`）、スケルトン、スプラッシュのフェードを使う。画面の切り替えはReactの `<ViewTransition>` で行い、動きは `app.css` の `::view-transition-*` に書く。

### 一覧

| 部品        | ファイル        | 使い方                                                                                                                                                                                                                                                                                                                                            |
| ----------- | --------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `Button`    | `button.tsx`    | 種類は `primary`（塗り）、`secondary`（`line` の枠）、`ghost`（枠なし・アイコンだけ）、`danger` と、枠の上で使う `sky`、`PageHeader` の右に置く `header`（スマホは `sky`、PCは `primary` の色）。大きさは高さ48px（`lg`）、40px、32px（`sm`）と、`PageHeader` の右に置く `header`（スマホは32px、PCは40px）。`<Link>` には `buttonClass()` を使う |
| `Input`     | `input.tsx`     | 1行の入力欄。ラベルは上に `text-label` で置く                                                                                                                                                                                                                                                                                                     |
| `Dialog`    | `dialog.tsx`    | `<dialog>` で作る。幅は最大512px、見出しは `text-heading`、ボタンは右寄せで主ボタンを右端に置く。暗幕のクリックで閉じる                                                                                                                                                                                                                           |
| `Menu`      | `menu.tsx`      | `popover` 属性で作るメニュー。「…」以外のボタンから開くときは `PopoverMenu` を使う。項目はPCで `px-4 py-2 text-label`、スマホで `px-6 py-3 text-body`。スマホでは画面の下から出し、下にスワイプすると閉じる                                                                                                                                       |
| `Tabs`      | `tabs.tsx`      | 溝の中を選択中の丸が滑るタブ。枠の上では `onFrame` を付ける。画面の途中に置いて上に固定するときは `StickyTabs`。数が多いときは `collapsible` を付け、入りきらない分を「その他」のメニューに入れる                                                                                                                                                 |
| `Avatar`    | `avatar.tsx`    | 角丸四角。大きさは `xs`（24px）、`sm`（32px）、`md`（40px）、`post`（40px、PCは48px）、`lg`（48px）、`xl`（88px）                                                                                                                                                                                                                                 |
| `Skeleton`  | `skeleton.tsx`  | 読み込み前の文字や数字の場所に置く丸い棒。左から右へ光が流れ、高さと幅はクラスで指定する                                                                                                                                                                                                                                                          |
| `Badge`     | `badge.tsx`     | 件数は `brand` の塗り、状態は `surface-2` の塗り、エラーの状態は `surface-2` の塗りに `danger` の文字                                                                                                                                                                                                                                             |
| `Periscope` | `periscope.tsx` | 潜望鏡の絵。枠の上だけで使う                                                                                                                                                                                                                                                                                                                      |

- チェックボックス・ラジオ・セレクトはブラウザ標準の要素を使う。色は `app.css` の `accent-color` で `brand` になる
- アイコンは lucide-react だけを使う。大きさはボタンや補足の中で `size-4`、投稿のアクションで `size-5`、ナビとタブで `size-6`

## Do's and Don'ts

- Do: 迷ったらこのファイルの値から選び、新しい値を作らない
- Do: 押せる部品は高さ40px以上にして、スマホで押しやすくする
- Do: ライトとダークの両方で見た目を確かめる
- Don't: `text-[15px]`、`p-[10px]`、`rounded-[14px]`、`#fff` のような任意値を書かない
- Don't: Tailwind標準の色、`font-medium`などの中間の太さ、`rounded-md` などほかの角丸を使わない
- Don't: カードを入れ子にしたり、影で区切ったりしない
- Don't: アカウントや人数を並べてサーバーの規模を見せない
- Don't: Bluesky公式の青や蝶のロゴに似せない
