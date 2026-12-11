# 発音練習ノート Webアプリ版

最新版「コンパクト操作版」の71音・正面／横アニメーション・発声タイミング・行選択・練習記録を維持し、PWA対応を追加。

## GitHub Pagesで公開（無料・一般公開）
1. GitHubで `hatsuon-practice` という Public リポジトリを作成。
2. このフォルダの中身（index.html、manifest.webmanifest、sw.js、3個のPNG、README.md、.nojekyll）をリポジトリ直下にアップロードしてコミット。
3. Settings → Pages → Build and deployment → Deploy from a branch → main / (root) → Save。
4. 公開URL（通常 `https://ユーザー名.github.io/hatsuon-practice/`）を確認。
5. iPhoneのSafariでURLを開き、共有メニューからホーム画面に追加。Webアプリとして開く設定があれば有効にする。ホーム画面のアイコンから一度オンラインで開き、オフライン準備完了を確認。

## 注意
- GitHub FreeのPagesは一般公開。個人情報、練習記録JSON、録音データなどをアップロードしないこと。
- 練習記録は端末・ブラウザのlocalStorageに保存され、自動同期されない。旧HTMLからは自動移行されない。記録はJSON書き出しで別途保管可能。現状ではJSONの再取り込み機能は未実装。
- 初回起動と参考資料の外部リンクは通信が必要。端末によるキャッシュ削除などで再接続が必要になることがある。
- 模式図による自主練習用教材。発音の正確さを自動判定する機能はない。

## Codexでの改良
このフォルダを開く。既存71音と発音内容を勝手に削除・変更しない。HTML/JavaScript/CSSのまま維持し、外部APIや有料サービスを導入しない。更新公開時はsw.jsのVERSIONを変更。ローカルテストは `python -m http.server 8000` をフォルダ内で実行し、http://localhost:8000/ を開く。
