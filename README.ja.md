<div align="center">
  <img src="mark.png" width="104" alt="クローム調のVILEロゴ">
  <h1>VILE</h1>
  <p>Windows向けのWeb開発ワークスペース</p>
  <p><a href="README.md">Русский</a> · <a href="README.en.md">English</a> · <strong>日本語</strong></p>
  <p><a href="https://github.com/spookytake/VILE/releases/latest">Windows x64版をダウンロード</a> · <a href="docs/guide.ja.md">ユーザーガイド</a> · <a href="#ソースから起動する">ソースから起動する</a></p>
</div>

![Violetテーマのホーム画面](docs/home.png)

VILEでは、ローカルで起動したサイトを3種類の画面幅で表示し、デザインカンプと見比べられます。見つけた差分をもとにAIエージェントへの作業指示を作成し、作業時間の記録から日報をまとめることもできます。

表示言語はロシア語、英語、日本語に対応しています。テーマはVioletと[Crimson](docs/crimson.png)の2種類です。

## 1分で試す

1. [VILE 1.0.0（Windows x64版）](https://github.com/spookytake/VILE/releases/download/v1.0.0/VILE-Setup-1.0.0.exe)をダウンロードします。インストーラーにデジタル署名はありません。SHA-256の値は[リリースページ](https://github.com/spookytake/VILE/releases/tag/v1.0.0)で確認できます。
2. **「レスポンシブ」** で **「ORBIT / DEMO」** を選びます。1つの画面をスクロールすると、ほかの2画面も連動します。
3. **「インスペクター」** で同じデモを開き、**「差分」** を選びます。2つの画面で異なる部分がピンク色で表示されます。

デモにアカウントやAPIキーは不要です。サーバーを用意する必要もありません。

## 主な機能

| 画面 | できること |
| --- | --- |
| プロジェクト | 開発サーバーの起動、ログの確認、ローカルサイトのプレビュー |
| レスポンシブ | Chromiumの3画面でのスクロール同期、PNGの書き出し |
| インスペクター | スライダー、重ね合わせ、ピクセル単位の差分表示による比較 |
| サイト診断 | 12項目のチェック、レポートの出力、必要に応じたECHOによる分析 |
| アセット | 画像の一括圧縮、WebP・AVIFへの変換、SVGの最適化、配色の抽出、フォント用CSSの生成 |
| ライブラリ | プロンプト、コードスニペット、指示書、メモのタグ管理 |
| タスク・タイマー | タスク別の時間計測、Mini VILEの最前面表示、日報の作成 |
| ECHO | Groqを使ったチャット、Markdown表示、コードのコピー |
| AI Hub | ターミナルのタブでCodex CLI・Claude Codeを実行、Cursorの起動、Gitのチェックポイント作成 |

| レスポンシブ表示 | ピクセル単位の差分 |
| --- | --- |
| ![レスポンシブ](docs/responsive.png) | ![インスペクター](docs/difference.png) |
| **アセット** | **サイト診断** |
| ![画像の圧縮](docs/assets.png) | ![ページの診断](docs/audit.png) |

## ソースから起動する

Windows x64、Node.js 24、npm、Gitを用意し、PowerShellで次のコマンドを順に実行します。

~~~powershell
git clone https://github.com/spookytake/VILE.git
cd VILE
npm ci
npm start
~~~

`npm run dist` を実行すると、`dist` フォルダーにインストーラーが生成されます。ビルド後にPowerShellで `./verify.ps1` を実行すると、パッケージ版をテストできます。結合テストにはGit、Codex CLI、Claude Codeを別途インストールしてください。

## データの扱いと制限事項

- 設定とチャット履歴はローカルのSQLiteに保存されます。GroqのAPIキーはElectronの `safeStorage` で暗号化されますが、チャットの本文は平文で保存されます。
- ECHOを使うと、入力したテキストと選択した画像がGroqに送信されます。外部CLIのデータの扱いは各ツールの方針に従います。
- 信頼できるフォルダー内のスクリプトだけを実行してください。Gitのチェックポイントに含まれるのは追跡対象のファイルです。未追跡の新規ファイルは別途保存してください。
- プレビューにはChromiumを使用します。Safari固有の挙動やタッチ操作は実機でも確認してください。

## 使用技術

Electron · React · TypeScript · Three.js · SQLite · Sharp · SVGO · xterm.js · node-pty

外部素材のライセンス表記は [third-party](third-party/) にあります。VILE独自のコードに適用するライセンスは未定です。
