# tojo-shelf-extension

Tulips（筑波大学附属図書館の OPAC）で本のページを開くと「本棚を見る」ボタンを出し、図書館情報学図書館のどの棚に並ぶかを、その場の窓で見せるブラウザ拡張機能です。個人による非公式のもので、筑波大学附属図書館とは関係ありません。

本棚の表示とデータは、[でんしとじょとしょ](https://tojo.miya-lis.net/)から読み込みます。この拡張機能には、ボタンと窓を出す部分だけが入っています。

- ボタンは、でんしとじょとしょに並んでいる本がページの文字から1冊だけ見つかったときに、「ブックマーク追加」の隣に出ます。書誌ID（NCID）を先に見て、無ければ ISBN で探します。
- 棚の位置・並び順と、多くの請求記号は推定です。実際の所在は Tulips の表示で確かめてください。

## 通信

- 並んでいる本の一覧（`books.json`）を、1日に1回 `tojo.miya-lis.net` から取ってブラウザに保存します。本を探すのはブラウザの中で、見ている本の情報は送りません。
- ボタンを押すと、`tojo.miya-lis.net` の本棚のページを開きます。新書の棚では、見えている本の背表紙の画像を opencover から読むので、その ISBN が opencover に伝わります。
- Tulips へ追加のアクセスはしません。

## ブラウザに入れる

- **Firefox（128 以上）:** `about:debugging#/runtime/this-firefox` →「一時的なアドオンを読み込む」→ `extension/manifest.json`。Firefox を閉じると消えます。
- **Chrome（121 以上）:** `chrome://extensions` → デベロッパー モード →「パッケージ化されていない拡張機能を読み込む」→ `extension` フォルダ。

## 中身

| ファイル | 役目 |
|---|---|
| `extension/find.js` | ページの文字から NCID と ISBN を探す |
| `extension/background.js` | 本の一覧を持ち、並んでいる本かどうかを答える |
| `extension/content.js` | ボタンと窓を出す |
| `extension/view.html`・`view.js` | 窓の中で、サイトの本棚のページを開く |

試験は `node --test tests/` です。書誌データは国立情報学研究所 CiNii Books（CC BY 4.0）を加工したものです。
