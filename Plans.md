# MIDI Sheet Music Viewer Plans.md

作成日: 2026-04-13

---

## Phase 1: 基盤構築

MIDI ファイルのアップロード、五線譜変換、表示、再生のための基盤を整備。

| Task | 内容 | DoD | Depends | Status |
|------|------|-----|---------|--------|
| 1.1  | React/Vite プロジェクト初期化 | `npm run dev` で開発サーバーが起動し、ブラウザで表示確認 | - | cc:完了 |
| 1.2  | MIDI ファイル drag & drop アップロード UI | ファイルをドロップエリアにドラッグ&ドロップすると、コンソールにファイル名が出力 | 1.1 | cc:完了 |
| 1.3  | MIDI → MusicXML 変換サービス実装 | MIDI ファイルを MusicXML に変換し、変換後のデータが返る | 1.2 | cc:完了 |
| 1.4  | 基本的エラー処理・ユーティリティ | 無効なファイル選択時にエラーメッセージを表示 | 1.2 | cc:完了 |

---

## Phase 2: 五線譜 表示

MIDI ファイルの内容を五線譜としてブラウザに表示。

| Task | 内容 | DoD | Depends | Status |
|------|------|-----|---------|--------|
| 2.1  | OpenSheetMusicDisplay (OSMD) セットアップ | npm install osmd 後、五線譜が表示される | 1.3 | cc:完了 |
| 2.2  | MusicXML → SVG  Rendering | 変換した MusicXML を OSMD で描画し、五線譜が表示される | 2.1 | cc:完了 |
| 2.3  | 五線譜スタイリング調整 | 楽譜のサイズ・レンダリング品質が適切 | 2.2 | cc:完了 |
| 2.4  | 複数トラック対応 | _multi-track MIDI_ の場合、すべてのトラックが表示される | 2.3 | cc:完了 |

---

## Phase 3: 再生機能

五線譜の再生コントロール機能。

| Task | 内容 | DoD | Depends | Status |
|------|------|-----|---------|--------|
| 3.1  | Tone.js オーディオプレーヤー導入 | Tone.js で MIDI 音色を再生 | 1.3 | cc:TODO |
| 3.2  | 再生コントロール UI (再生/停止/一時停止) | 各ボタン押下で期待する動作を実行 | 3.1 | cc:TODO |
| 3.3  | 再生位置ハイライト | 現在再生中の音符をハイライト表示 | 3.2 | cc:TODO |
| 3.4  | シークバー機能 | シークバーで任意の位置にシーク可能 | 3.3 | cc:TODO |
| 3.5  | 再生速度コントロール | 0.5x〜2.0x の速度変更が可能 | 3.2 | cc:TODO |

---

## Phase 4: Unity 埋め込み対応

Unity アプリケーションへの組み込み 지원을 위한 JS/Unity 通信 Layer 実装。

| Task | 内容 | DoD | Depends | Status |
|------|------|-----|---------|--------|
| 4.1  | Unity 向け JavaScript API 設計・実装 | `loadMIDI()`, `play()`, `pause()`, `stop()`, `seek()` が正しく動作 | 1.3 | cc:TODO |
| 4.2  | Unity プラグイン (C#) 実装 | Unity 上で JavaScript と通信する C# ラッパークラス | 4.1 | cc:TODO |
| 4.3  | デモシーン作成 | Unity WebGL ビルドで MIDI 表示・再生が動作 | 4.2 | cc:TODO |
| 4.4  | ドキュメント作成 | usage/README.md に利用方法を記載 | 4.3 | cc:TODO |

---

## Phase 5: リファクタリング & 品質向上

	code quality, documentation, and final polish.

| Task | 内容 | DoD | Depends | Status |
|------|------|-----|---------|--------|
| 5.1  | TypeScript 型定義 完全化 | すべてのファイルで TS エラー 0 | Phase 1-4 | cc:TODO |
| 5.2  | ESLint/Prettier 設定適用 | lint エラー 0、フォーマット整列 | 5.1 | cc:TODO |
| 5.3  | README 整備 | installation, usage を記載 | Phase 1-4 | cc:TODO |
| 5.4  | 最終動作確認 | localhost で全機能が正常に動作 | 5.3 | cc:TODO |