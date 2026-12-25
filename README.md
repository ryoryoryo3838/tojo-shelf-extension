# tojo-shelf-extension

Tulips（筑波大学附属図書館の OPAC）で本のページを開くと「本棚を見る」ボタンを出し、図書館情報学図書館のどの連に並ぶかを、その場の窓で見せるブラウザ拡張機能です。個人による非公式のもので、筑波大学附属図書館とは関係ありません。

**棚のデータは含めていないので、このままでは動きません。** 作り方は下の「データを作る」にあります。

- 棚のデータは拡張機能の中に置きます。見ているページの内容はどこにも送りません。Tulips へ追加のアクセスもしません。
- 新書の棚を開いたときだけ、実物の背表紙の画像を opencover から読みます。見えている本の ISBN が opencover に伝わります。
- 棚の位置・並び順と、多くの請求記号は推定です。
- ボタンは、[でんしとじょとしょ](https://tojo.miya-lis.net/)に並んでいる本がページの文字から1冊だけ見つかったときに、「ブックマーク追加」の隣に出ます。書誌ID（NCID）を先に見て、無ければ ISBN で探します。

## データを作る

`extension/view/` と `extension/books.json` はリポジトリに入れていません。書架を組み立てるプログラム（`core`。まだ公開していません）で作った作業フォルダから、`make.py` で写します。

```bash
cd <core>
uv run python examples/tojo/import.py <cinii*.json のあるフォルダ> <作業フォルダ>
uv run python -m tana all examples/tojo/library.json <作業フォルダ>
cd <このリポジトリ>
python3 make.py <core> <作業フォルダ> <でんしとじょとしょの index.html>
```

## ブラウザに入れる

- **Firefox:** `about:debugging#/runtime/this-firefox` →「一時的なアドオンを読み込む」→ `extension/manifest.json`。Firefox を閉じると消えます。
- **Chrome:** `chrome://extensions` → デベロッパー モード →「パッケージ化されていない拡張機能を読み込む」→ `extension` フォルダ。

## 試験

```bash
node --test tests/
python3 -m unittest discover tests
```

## 中身

| ファイル | 役目 |
|---|---|
| `extension/find.js` | ページの文字から NCID と ISBN を探す |
| `extension/content.js` | ボタンと窓を出す |
| `extension/view.html`・`view.js` | 本のある連を開き、その本を選ぶ |
| `extension/shelf.js` | 連の本棚を表示する部品（`core` の SDK の写し） |
| `make.py` | 棚のデータと `shelf.js` を写し、本から連を引く表 `books.json` を作る |

`make.py` で写す書誌データは、国立情報学研究所 CiNii Books（CC BY 4.0）を加工したものです。
