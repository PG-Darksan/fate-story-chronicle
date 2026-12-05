# Fate Chronicle — Fateシリーズ 時系列ストーリー完全解説アーカイブ

**公開URL（GitHub Pages）**: https://pg-darksan.github.io/fate-story-chronicle/

『Fate/stay night』『Fate/Zero』『Fate/Grand Order（第1部〜第2部終章）』『Fate/EXTRA』『Fate/Apocrypha』『プリズマ☆イリヤ』『Fate/strange Fake』『Fate/Prototype』『Fate/Samurai Remnant』など、全8大シリーズ・42章のストーリーを**世界線分岐図**と**作中時系列順**で徹底解説する静的Webアーカイブサイトです。

## 主な機能

- **インタラクティブ世界線分岐マップ（SVG）**: 冬木第三次聖杯戦争・2004年FGO冬木・1970年代魔力枯渇など、8大シリーズの分岐関係を視覚的に俯瞰し、クリックで該当解説へ直接ジャンプできます。
- **シリーズ別・時系列ストーリー完全解説（全8系統・42章）**:
  1. 冬木・stay night 本編系（9章：御三家起源〜Zero〜事件簿〜stay night 3ルート〜hollow〜冒険〜大聖杯解体）
  2. Fate/Grand Order 系（8章：2004年冬木〜第1部〜1.5部〜第2部異聞帯〜奏章Ⅰ〜Ⅳ〜第2部終章）
  3. Fate/EXTRA・ムーンセル系（6章：大枯渇〜EXTRA/Record〜CCC〜Last Encore〜EXTELLA〜LINK）
  4. Fate/Apocrypha 系（4章：第三次大聖杯強奪〜黒赤聖杯大戦〜空中庭園決戦〜後日談）
  5. プリズマ☆イリヤ 系（5章：第四次未然阻止〜無印〜ツヴァイ〜雪下の誓い〜ドライ）
  6. Fate/strange Fake 系（3章：冬木模倣〜Whispers of Dawn〜2026年TVアニメ本編）
  7. Fate/Prototype 原典系（3章：蒼銀のフラグメンツ〜Prototype〜Labyrinth）
  8. 時代劇・独立・日常系（4章：Samurai Remnant〜type Redline〜Requiem〜衛宮ごはん）
- **作中時系列順 / 発表順のワンクリック切替**
- **ネタバレ保護モード（一括切替＆各章個別開閉）**
- **視聴・読了チェック機能**（`localStorage` に自動保存）
- **全シリーズ横断・年代順マスター年表**（キーワード検索・シリーズ絞り込み・解説ジャンプ機能）
- **目的別おすすめ履修順ガイド（4ルート）＆ 基礎用語辞典（16語）**
- **リアルタイム来客数カウンター**（3層耐障害構成：Abacus → CountAPI → localStorageフォールバック、累計・本日JST・ブラウザ別訪問回数を表示）
- **HisatorNotebook（https://hisator-notebook.com/）スポンサー広告バナー搭載**

## 技術構成

- Pure HTML5 / Vanilla CSS / Vanilla JavaScript（ビルド不要・GitHub Pages即配信対応）
- `.nojekyll` による静的配信最適化
