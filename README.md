# AstraTracker

Next.js と Web Audio で動くローカル用トラッカー。Node.js 24 と npm で確認済みです。

## 起動

1. npm ci
2. npm run dev
3. [AstraTracker を開く](http://127.0.0.1:3000)

本番モードは npm run build のあと npm start で起動します。npm test で音声と XM のテストを実行できます。

## 音楽と編集

- 起動曲は [Elwood / Sweet Dreams](https://www.hornet.org/music/songs/1996/e/elw-swee.zip)。Space で再生と一時停止。初回の楽曲取得にはネット接続が必要です。取得した ZIP は .cache に保存します。
- Hornet Archive の「すべて見る」で曲名・作者・年・形式から検索。収録対象は [Hornet の songs](https://www.hornet.org/music/songs/) の公開索引から取得できた MOD / XM / S3M / IT の 6,603 件。ZIP 内の最初の対応曲を開きます。索引と実データが一致しない場合や未対応の圧縮形式もあります。node catalog.mjs で索引を再取得できます。原曲の権利は各権利者に帰属します。
- 矢印キーで移動、Enter またはダブルクリックでセル編集。「編集」をオンにして Z から M、Q から U の鍵盤で入力、1 でキーオフ、Delete で消去。Ctrl+Z / Y はセルの変更を取り消し・やり直し。曲の構造や音色を変更する前には保存してください。
- CH ヘッダーをクリックするとミュート。横スクロールでほかのチャンネルへ移動。パターン番号、行、楽器番号、音量列、エフェクト引数は16進数です。XM の音量列は 10 から 50 が音量 0 から 64 です。
- XM 1.04 は XM 保存に対応。設定ボタンで曲名・曲順・チャンネル数・行数を変更。「サンプル」では WAV を読み込み、選択楽器を単一サンプルに置換します。単一サンプル楽器は音量、パン、移調、ループ、逆再生、ノーマライズに対応。WAV 取り込みは最大60秒、モノラル 8363 Hz へ変換します。
- その他の対応形式は原曲とセルの変更をまとめた .astra 形式で保存し、「開く」で再編集できます。WAV 書き出しは約10分まで。FastTracker II の全機能の再現には至っていません。エンベロープや複数サンプルの鍵盤割り当ての編集、MIDI 入力、原機との完全なエフェクト互換などは未対応です。

## Codex 自動作曲

同じユーザーで Codex CLI をインストールし、codex login で認証します。Windows は npm グローバルインストールを想定し、別の場所では CODEX_JS 環境変数で codex.js を指定できます。ほかの OS では PATH 上の codex を使います。

「自動作曲」でスタイル、短調のキー、BPM を選択します。サーバーは [codex exec](https://developers.openai.com/codex/noninteractive/) を一時ディレクトリで読み取り専用、構造化出力、セッション保存なしで実行します。作曲条件のみを送ります。ログイン中のアカウントの利用枠を消費します。作曲 API は HTTP の localhost / 127.0.0.1 同一オリジン専用です。外部公開を想定していません。

Codex が8小節のコードルート、リード、ベースとドラムのパターンを作ります。ブラウザが FM 合成した8音色を16ビット PCM WAV に変換し、WAV の PCM をデルタ符号化して XM に格納します。生成例は examples/Neon-Run.xm と examples/Neon-Run.wav です。


## Hornet Archive のランキング

「Top 100」は [The Mod Archive の Most Downloaded Modules](https://modarchive.org/index.php?request=view_chart&query=tophits) の2026年12月時点の累計ダウンロード数を使います。上位1,000件のうち Hornet の曲と照合し、このアプリで読み込めた114曲の上位100曲です。集計値とリンク先 ID は lib/downloads.json に保存しており、自動更新は行いません。

「All tracks」では全曲を検索できます。Popularity はダウンロード数のある曲を先に並べ、数値がない曲は Hornet の評価順に表示します。年は Hornet の収録フォルダに対応します。作者名をクリックすると曲ごとの表記の違いを一部吸収し、共作を含めて収録曲を表示します。

## スマートフォンと PWA

- npm run build でマニフェスト、アイコン、音声変換用 Worker、オフライン起動用の Service Worker を作成します。オフライン起動は本番ビルドで有効です。npm start はこの PC の 127.0.0.1 専用です。
- 同一 LAN の端末から試聴する場合は別途 npm run mobile を実行します。接続先がターミナルに表示され、.cache/mobile-qr.png に QR コードができます。既定はプライベート IPv4 のポート 3100 です。MOBILE_HOST と MOBILE_PORT で変更できます。LAN サーバーは閲覧用の GET / HEAD のみを受け付け、Codex の作曲 API は公開しません。信頼する LAN でのみ起動してください。
- HTTP の LAN アドレスではオンライン再生のみです。インストールとオフライン起動にはスマホが信頼する HTTPS が必要です。MOBILE_CERT と MOBILE_KEY に、アクセス先に対応する証明書チェーンと秘密鍵の PEM ファイルパスを設定して npm run mobile を起動できます。証明書がホスト名用ならその名前でアクセスしてください。秘密鍵は public の外に置いてください。
- HTTPS で初回起動後、iPhone は Safari の共有メニュー、Android は Chrome のメニューからホーム画面へ追加できます。Offline に直近の Hornet の曲を最大30曲保存します。起動曲を優先して保持します。保存領域やブラウザーの設定によりキャッシュが消えることがあります。
- Listen で再生、Studio で編集します。標準の音声プレーヤーへ渡すために、端末内で曲を一時的に WAV に変換します。約6分15秒を超える曲や XM 以外の編集済みモジュールなどはリアルタイム再生を使います。ロック画面での操作やバックグラウンド再生の可否は端末や OS によります。
