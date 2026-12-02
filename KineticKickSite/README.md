# KineticKickSite — V26.12.03.0520

原神「星々の幻境」Kinetic Kick の非公式ファンサイト。

## 構成
- index.html：ゲーム紹介、競技の見どころ、7役職、プレイガイド、アジアサーバーのステージコード、関連リンク、非公式表記。
- assets/site.css：青空・鉄骨競技場・芝生・オレンジのボールをモチーフにしたレスポンシブデザイン。全体の配色をネイビー、スカイブルー、オレンジ、白系に統合。
- assets/arena.svg：競技場と花模様のボールのオリジナルイメージイラスト。
- assets/moment-air.svg、moment-skill.svg、moment-goal.svg：浮き球、スキル軌跡、ゴール演出のコンセプトイラスト。
- assets/icon.svg：花模様のオレンジ色のボールをモチーフにした独自アイコン。
- assets/site.js：幻境コードのコピー操作。失敗時はコード選択を案内。
- sitemap.xml：本サイトのURL。

## 今回の変更と設計方針
2026年8月29日〜10月9日の提供プレイ映像10本（参考資料）をもとに、旧来の一般的なサッカー風ビジュアルを刷新。実際の青空、透明な壁、鉄骨構造、緑のフィールド、白線、赤・青の縁、オレンジ色の白い花模様のボール、金色・紫のスキル演出、得点時の花火を独自のSVGで表現した。スクリーンショットや動画の転載ではない。動画中のプレイヤー名・UID・チャット等を公開しないため、元動画・切り出し画像をリポジトリへ追加しない。役職は旧資料の呼称に合わせ、風剣士を剣士（片手剣）に修正。数値や最新仕様の新規断定は行わない。

## 運用
外部API、ビルド、ログイン、Cookie、旧Discord Activity、旧シミュレーション、旧メンバー名簿は使用しない。公開版シミュレーター（https://doncha6010.github.io/kinetic-kick-sim/）と活動チームの一例（https://1chigomilk.github.io/TeaPartyDiscordServer/）へのリンクは保持。ゲーム運営・制作者とは無関係。役職情報は旧資料（2026年10月）に基づく参考情報。ステージコードの既存参照先は https://miliastra.world/levels/4440976634?region=asia と https://miliastra.world/levels/13030911226?region=asia 。

公開：https://1chigomilk.github.io/KineticKickSite/
他サイトやリポジトリのルート設定は変更しない。
