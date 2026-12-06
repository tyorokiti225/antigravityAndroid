# Antigravity IDE スマホ専用チャット操作ツール

Windows PC 上で動作している Antigravity IDE のチャットパネルだけを、Android スマートフォンのブラウザから Tailscale 経由で安全に閲覧・操作できるローカルブリッジアプリです。

## 特徴

- **CDP ブリッジ接続**: `http://127.0.0.1:9000/json` から Antigravity IDE を自動検出し、MutationObserver + ポーリングで低遅延同期します。
- **スマホ最適化 UI / PWA**: 縦長画面に最適化したダークテーマ UI、コードブロックの折り返し＆コピーボタン、スマート自動スクロール、「Approve / Reject / Stop」用の大型タップボタンを搭載しています。
- **セキュリティ対策**: `config.json`（または環境変数 `BRIDGE_PASSWORD`）によるパスワード認証＋HttpOnly セッション Cookie＋レートリミット＋HTML サニタイズを備えています。
- **保守性**: DOM セレクタ・抽出・送信ロジックを [`src/selectors.js`](src/selectors.js) に分離し、`npm run inspect-dom` で実 IDE の DOM 調査ができます。

## セットアップ

1. 依存パッケージのインストール（初回のみ）:
   ```powershell
   npm install
   ```
2. 設定ファイルの準備:
   [`config.example.json`](config.example.json) を参考に `config.json` の `"password"` を任意の強固なパスワードに設定してください（環境変数 `BRIDGE_PASSWORD` でも上書きできます）。

## 使い方

### 1. Antigravity IDE を CDP 付きで起動する

すでに Antigravity IDE が `--remote-debugging-port=9000` なしで起動している場合は、**一度すべての IDE ウィンドウを完全に終了してから**以下を実行してください。

```powershell
.\start-ide-cdp.ps1 -WorkspacePath "C:\xampp\htdocs\antigravityanroid"
```

またはバッチファイルから実行:
```bat
start-ide-cdp.bat
```

※強制再起動したい場合は `.\start-ide-cdp.ps1 -ForceRestart` が使えます（作業中の未保存ファイルにご注意ください）。

確認 URL: `http://127.0.0.1:9000/json`

### 2. ブリッジサーバーを起動する

```powershell
.\start-server.ps1
```
または `start-server.bat` を実行します。起動時にローカル URL と Tailscale URL が表示されます。

### 3. Android スマホから Tailscale 経由で接続する

1. PC と Android スマホの両方で Tailscale に接続していることを確認します。
2. Android のブラウザ（Chrome 等）で `http://<PCのTailscale IP>:3563` を開きます。
3. `config.json` に設定したパスワードでログインします。
4. ブラウザメニューの「ホーム画面に追加」から PWA としてインストールするとアプリのように使えます。

#### スマホから接続できない場合（Windows ファイアウォール）

Windows Defender ファイアウォールがポート `3563` をブロックしている場合は、管理者権限の PowerShell で以下を実行して Tailscale / プライベート接続を許可してください。

```powershell
New-NetFirewallRule -DisplayName "Antigravity Mobile Bridge (3563)" -Direction Inbound -Protocol TCP -LocalPort 3563 -Action Allow
```

## DOM 構造が変わった場合（メンテナンス）

Antigravity IDE のアップデート等でチャット欄やボタンが取得できなくなった場合：

1. IDE を CDP 付きで起動した状態で以下を実行し、実際の DOM 構造を確認します。
   ```powershell
   npm run inspect-dom
   ```
2. 出力されたコンテナ ID・入力欄・ボタン属性に合わせて [`src/selectors.js`](src/selectors.js) の `SELECTORS` を更新してください。
3. 構造化チャット表示が一時的に追従できない場合でも、画面右上の「原文」ボタンでコンテナ HTML のスナップショット表示に切り替えられます。

## テスト

```powershell
npm test
```
