# Antigravity Mobile Chat Bridge

Windows PC 上で動作している **Antigravity IDE のチャットパネル** を、スマートフォン（Android / iPhone）や別 PC のブラウザから **Tailscale 経由** で安全に閲覧・操作できるローカルブリッジアプリです。


> [!CAUTION]
> **セキュリティ上の重要な注意（閉域網専用・免責事項）**
> - **インターネットへ直接公開しないでください**: 本システムは認証後に **任意の PowerShell コマンド実行・開発フォルダ内のファイル読み書き・IDE 操作** を行うことができ、通信は平文 HTTP です。ルーターのポート開放や ngrok 等でパブリック公開すると PC 乗っ取りの重大なリスクになります。必ず **Tailscale 等の閉域 VPN 内のみ** で運用してください。
> - **強固なパスワードを設定してください**: `config.json`（または環境変数 `BRIDGE_PASSWORD`）には十分に長く推測困難なパスワードを設定し、第三者と共有しないでください。
> - **非公式ツール・無保証（免責）**: 本ツールは Antigravity IDE の CDP（Chrome DevTools Protocol）を利用する非公式の個人開発ツールであり、IDE のアップデート等により予告なく動作しなくなる場合があります。本ソフトウェアの利用によって生じたいかなる損害（データ損失・セキュリティ事故等）についても、作者は一切の責任を負いません。自己責任でご利用ください。

## 主な機能（システム特徴）

- **リアルタイムチャット同期・承認操作**: Antigravity IDE のチャット履歴を低遅延同期し、スマホからプロンプト送信や `Approve / Reject / Stop` を大きく押しやすいボタンで操作できます。
- **思考中の順番待ち（キュー）**: Gemini が思考中に次のプロンプトを送っても消えず、IDE と同様に順番待ちリストへ追加されます。**→（強制実行）** や **ゴミ箱アイコン（削除）** に対応し、応答完了後は先頭から自動で順番送信されます。
- **開発フォルダのファイル構成閲覧・手打ちコード編集・新規ファイル作成**: 「フォルダ」モーダル内から、IDE で開いている開発フォルダのファイル一覧確認・中身閲覧・直接コード編集（保存）・新規ファイル作成まで完結できます。すべて**横スクロールなしの画面幅折り返し UI** でスマホでも読み書きしやすい設計です。
- **PowerShell 実行＆ワンタップ再起動（PS ボタン）**: 対象フォルダ（IDE の開発フォルダ／ブリッジ本体）を選んで任意の PowerShell コマンドを実行できます。画面中央の独立確認モーダル・リアルタイム進行状況バー・見やすいログカードを備え、`git pull` / `git status` / `git diff` / `npm test` / `ブリッジ更新＆再起動`（`restart-server.ps1` による安全な独立再起動）をワンタップで実行できます。
- **承認待ち・応答完了の通知**: 通知トグルを ON にしておくと、承認待ち（`Approve / Reject`）や応答完了のタイミングでブラウザ通知とバイブレーションでお知らせします。
- **AI モデル／思考レベル切替・履歴・Gemini 使用制限バー**: モデル／Effort 変更、チャット履歴切替、新規チャット開始、Gemini の 5 時間枠・週次枠の使用制限 % 表示に対応しています。
- **レスポンシブ & PWA 対応（Android / iPhone）**: スマホ縦・横・タブレット・PC に自動最適化され、Tailscale 経由の閉域網＋パスワード認証＋HTML サニタイズ＋パストラバーサル対策で安全に利用できます。

---

## 事前に必要なもの

1. **Windows PC**（Antigravity IDE インストール済み）
2. **Node.js 18 以上**（[公式サイト](https://nodejs.org/) の LTS 版をインストール）
3. **Git**（[Git for Windows](https://git-scm.com/download/win)）
4. **Tailscale アカウント**（PC とスマホの両方にインストール・同じアカウントでログイン）

---

## ゼロからのセットアップ手順

### ステップ 1：Tailscale のダウンロードと設定（PC ＆ スマホ）

外出先から自宅・職場の PC に安全に接続するため、閉域 VPN の **Tailscale** を使います（ポート開放や ngrok は不要です）。

1. **Windows PC にインストール**
   - [https://tailscale.com/download/windows](https://tailscale.com/download/windows) からインストーラーをダウンロードして実行します。
   - タスクバーの Tailscale アイコンからログインします（Google / GitHub / Microsoft アカウント等で無料登録可能）。
2. **スマートフォンにインストール**
   - Android は Google Play、iPhone は App Store で **「Tailscale」** をインストールします。
   - **PC と同じアカウント** でログインし、VPN 接続を ON にします。
3. **PC の Tailscale IP を確認**
   - PC の PowerShell で以下を実行し、`100.x.x.x` 形式の IP アドレスを控えます。
     ```powershell
     tailscale ip -4
     ```

---

### ステップ 2：リポジトリの取得と初期設定

PowerShell を開き、任意の作業フォルダで以下を実行します。

```powershell
git clone https://github.com/tyorokiti225/antigravityAndroid.git
cd antigravityAndroid
npm install
```

次に、設定ファイル `config.json` を作成します。

```powershell
Copy-Item config.example.json config.json
notepad config.json
```

開いた `config.json` のうち、少なくとも **`password`** と **`workspaceRoot`** を自分の環境に合わせて書き換えて保存してください。

```json
{
  "host": "0.0.0.0",
  "port": 3563,
  "cdpHost": "127.0.0.1",
  "cdpPort": 9000,
  "password": "ここに強固なパスワードを設定",
  "pollIntervalMs": 500,
  "sessionTtlMs": 86400000,
  "workspaceRoot": "C:\\Users\\あなたのユーザー名\\Projects",
  "targetUrlHints": ["extensionView=true", "hostVariant=antigravity", "workbench", "antigravity", "index.html"]
}
```

> **ポイント**
> - `config.json` は `.gitignore` に登録されているため、GitHub へ誤ってアップロードされることはありません。
> - `workspaceRoot` には、普段プロジェクトフォルダを置いている親ディレクトリを指定してください（例：`C:\\xampp\\htdocs` や `C:\\Users\\taro\\Documents\\dev`）。JSON 内なので `\` は `\\` と 2 つ重ねます。
> - 環境変数 `BRIDGE_PASSWORD` を設定している場合は、そちらが優先されます。

---

### ステップ 3：Antigravity IDE のショートカット設定（CDP 有効化）

ブリッジが Antigravity IDE のチャット画面を読み取るため、IDE を **`--remote-debugging-port=9000`** 付きで起動する必要があります。

以下の **方法 A（自動・おすすめ）** または **方法 B（手動）** のどちらかを設定してください。

#### 方法 A：付属スクリプトでショートカットを一括設定する（おすすめ）

PowerShell で以下を実行すると、デスクトップ・スタートメニュー・タスクバーピン留めの `Antigravity IDE.exe` ショートカットすべてに `--remote-debugging-port=9000` を自動で付与します（元の `.lnk` は `.bak` としてバックアップされます）。

```powershell
powershell -ExecutionPolicy Bypass -File .\install-cdp-shortcuts.ps1
```

※元に戻したい場合：
```powershell
powershell -ExecutionPolicy Bypass -File .\install-cdp-shortcuts.ps1 -Uninstall
```

#### 方法 B：ショートカットの「リンク先」を手動で編集する

1. デスクトップ（またはスタートメニュー）の **Antigravity IDE** ショートカットを右クリック → **「プロパティ」** を開きます。
2. **「ショートカット」タブ →「リンク先(T)」** の末尾に、半角スペースを 1 つ空けて `--remote-debugging-port=9000` を追記します。
   - 変更前の例：
     ```text
     "C:\Users\あなたのユーザー名\AppData\Local\Programs\Antigravity IDE\Antigravity IDE.exe"
     ```
   - 変更後の例：
     ```text
     "C:\Users\あなたのユーザー名\AppData\Local\Programs\Antigravity IDE\Antigravity IDE.exe" --remote-debugging-port=9000
     ```
3. **「OK」** を押して保存します。

#### IDE を再起動して CDP が有効か確認する

1. すでに Antigravity IDE が開いている場合は、**すべてのウィンドウを完全に終了**します。
2. 設定したショートカットから Antigravity IDE を起動します（または `.\start-ide-cdp.ps1 -WorkspacePath "C:\開きたいフォルダ"` でも起動できます）。
3. PC のブラウザで `http://127.0.0.1:9000/json` を開き、JSON が表示されれば成功です。

---

### ステップ 4：Windows ファイアウォールの許可設定（初回のみ）

スマホから PC のポート `3563` へ接続できるよう、**管理者として実行した PowerShell** で以下を 1 回だけ実行します。

```powershell
New-NetFirewallRule -DisplayName "Antigravity Mobile Bridge (3563)" -Direction Inbound -Protocol TCP -LocalPort 3563 -Action Allow
```

※`config.json` で `port` を変更した場合は、`3563` をその番号に置き換えてください。

---

### ステップ 5：ブリッジサーバーの起動

用途に合わせて以下のいずれかで起動します。

#### パターン 1：手動で起動する（まず動作確認したい場合）

```powershell
.\start-server.ps1
```
または `start-server.bat` をダブルクリックします。コンソールにローカル URL と Tailscale URL が表示されます。

#### パターン 2：Windows 起動時にバックグラウンドで自動起動させる（普段使いにおすすめ）

```powershell
powershell -ExecutionPolicy Bypass -File .\install-startup.ps1
```

これにより、Windows のスタートアップに `AntigravityMobileBridge.lnk` が登録され、黒画面を出さずにバックグラウンドで常駐起動します（クラッシュ時も 3 秒後に自動復帰・ログは `%TEMP%\antigravity-bridge.log` に出力）。

- バックグラウンドを手動で停止したい場合：`.\stop-server.ps1`
- 自動起動を解除したい場合：`powershell -ExecutionPolicy Bypass -File .\install-startup.ps1 -Uninstall`

---

### ステップ 6：スマホ／ブラウザから接続する

1. PC とスマホの両方で **Tailscale が ON** になっていることを確認します。
2. スマホのブラウザ（Chrome / Safari 等）で以下を開きます。
   ```text
   http://<ステップ1で確認したPCのTailscale IP>:3563
   ```
   （PC 本体から確認する場合は `http://127.0.0.1:3563`）
3. `config.json` に設定したパスワードを入力してログインします。
4. ブラウザのメニューから **「ホーム画面に追加」** を選ぶと、PWA アプリとしてフルスクリーンで快適に利用できます。

---

## 日常の操作ガイド

| ヘッダーボタン | 機能 |
| --- | --- |
| **フォルダ** | 現在開いている開発フォルダの **ファイル構成閲覧・中身表示・手打ち編集・新規ファイル作成** と、開発フォルダの切替／新規作成を行えます。 |
| **PS** | 任意の PowerShell コマンドを中央確認モーダル＋進行状況ログ付きで実行します。`git pull` / `git status` / `git diff` / `npm test` / `ブリッジ更新＆再起動` のプリセットを搭載しています。 |
| **履歴** | IDE 側のチャット履歴一覧を切り替えたり、新しいチャットを開始したりできます。 |
| **再接続** | Antigravity IDE（CDP ポート 9000）との接続を強制リフレッシュします。 |
| **終了** | ログアウトしてログイン画面へ戻ります。 |

- **Gemini 制限バー**: 画面上部に Gemini の 5 時間枠・週次枠の残量 % を表示します。「更新」ボタンで手動再取得できます。
- **順番待ちキュー**: Gemini が思考中にメッセージを送信すると、入力欄の上にある順番待ちリストへ追加されます。**→** で即時強制実行、**ゴミ箱アイコン** で削除できます。
- **通知 ON / OFF**: 入力欄上部の「通知」ボタンを ON にすると、承認待ちや応答完了をブラウザ通知＆バイブレーションで受け取れます。

---

## スマホで開発サイトをプレビューしながら開発する方法（Android / iPhone 対応）

Tailscale を使うと、PC 上で動かしている開発サーバーの画面をスマホで直接プレビューしながら、**Antigravity Bridge UI** と **Web 版 Gemini Task** を併用して外出先から開発できます。

### 1. PC 側で開発サーバーを外部（Tailscale）から見られるように起動する

開発サーバーを `0.0.0.0` で待ち受けて起動します（初回のみ Windows ファイアウォールで該当ポートを許可してください）。

- **Laravel**: `php artisan serve --host=0.0.0.0 --port=8000`
- **Vite / Vue / React**: `npm run dev -- --host`（必要に応じて `vite.config.js` の `server.hmr.host` に PC の Tailscale IP を指定）
- **XAMPP (Apache)**: ポート `80`（そのまま `http://<PCのTailscale IP>/<プロジェクト名>` でアクセス可能）

### 2. スマホでの開発サイクル

スマホのブラウザで次のタブを行き来して進めます：

1. **開発サイト確認タブ**: `http://<PCのTailscale IP>:<開発ポート>` で実機表示を確認
2. **Antigravity Bridge タブ**: `http://<PCのTailscale IP>:3563` で IDE への指示・承認・サーバー操作
3. **Web 版 Gemini Task** で GitHub へ修正をプッシュした場合：Antigravity Bridge の **「PS」ボタン → `git pull origin main`** を実行し、開発サイト確認タブをリロードすれば即座に反映を確認できます。

### 3. Android と iPhone（iOS）の相違点

基本操作は共通ですが、以下の点のみ異なります。

| 項目 | Android | iPhone（iOS） |
| --- | --- | --- |
| **Tailscale アプリ** | Google Play からインストール | App Store からインストール |
| **PWA（ホーム画面追加）** | Chrome → 右上メニュー（⋮）→「ホーム画面に追加」／「アプリをインストール」 | **Safari** → 共有アイコン（□↑）→「ホーム画面に追加」（※iOS 版 Chrome ではフルスクリーン PWA になりません） |
| **初回接続時の権限** | 追加権限なし | 「ローカルネットワーク上のデバイスの検索および接続」が表示されたら **「許可」** を選択 |
| **HTTP 環境での注意** | カメラ・位置情報など HTTPS 必須 API を使う開発サイトは `tailscale serve` を利用 | 同左。加えて iOS Safari はバックグラウンド遷移時に通信が一時停止しやすいため、復帰時に自動再接続されます |

---

## トラブルシューティング

- **「IDE 未接続」のままにならない / 接続できない**
  1. Antigravity IDE を一度 **完全終了** し、ステップ 3 で設定したショートカット（または `.\start-ide-cdp.ps1 -ForceRestart`）から起動し直してください。
  2. PC のブラウザで `http://127.0.0.1:9000/json` が開けるか確認してください。
- **スマホからページが開けない**
  - PC とスマホの Tailscale が両方 ON か、ステップ 4 のファイアウォール設定（ポート `3563`）が通っているか確認してください。
- **アップデート後に画面が古いまま / 404 が出る**
  - `git pull origin main` の後にブリッジサーバーを再起動（`.\stop-server.ps1` → `.\start-server.ps1`、または UI の「PS」→「ブリッジ再起動」）し、ブラウザをスーパーリロードしてください。
- **IDE アップデートで DOM 構造が変わった場合（開発者向け）**
  ```powershell
  npm run inspect-dom
  node src/inspect-usage.js
  ```
  出力された DOM 情報をもとに `src/selectors.js` を調整してください。一時的に構造化チャット表示が崩れた場合は、入力欄右上の **「原文」** ボタンでスナップショット表示へ切り替えられます。

---

## テスト実行

```powershell
npm test
```

---

## ライセンス

[MIT License](./LICENSE)
