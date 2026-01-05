# Task Tree - タスク管理アプリ

## 🎯 概要

Task Treeは、プロジェクト管理のための3つのビュー（構造・パイプライン・タイムライン）を提供する、直感的なタスク管理アプリケーションです。

## ✨ 主な機能

### 認証機能
- ✅ メールアドレス + パスワードでのサインアップ/ログイン
- ✅ Googleアカウントでのログイン
- ✅ セッション管理（自動ログイン保持）
- ✅ ユーザー情報表示とログアウト

### データベース機能
- ✅ クラウドデータベース（Supabase PostgreSQL）
- ✅ ユーザーごとのデータ分離（Row Level Security）
- ✅ 自動保存（1秒ごと）
- ✅ 複数デバイス間のデータ同期

### タスク管理
- ✅ ツリー構造でのタスク管理
- ✅ 週間ビュー（パイプライン）
- ✅ ガントチャート（タイムライン）
- ✅ チーム管理とアサイン機能
- ✅ ドラッグ&ドロップでのタスク移動
- ✅ キーボードショートカット

### ローカルモード
- ✅ Supabase未設定時は localStorage を使用
- ✅ オフラインでも動作

## 🌐 公開URL

- **本番環境**: https://kaleidoscopic-cocada-6ef70e.netlify.app
- **GitHub**: https://github.com/Kokiaibot/task-tree

## 📥 セットアップ

詳細なセットアップ手順は [COMPLETE_SETUP_GUIDE.md](./COMPLETE_SETUP_GUIDE.md) を参照してください。

### クイックスタート

1. **依存関係のインストール**
   ```bash
   npm install
   ```

2. **環境変数の設定**
   `.env.local.example` を `.env.local` にコピーして、Supabaseの認証情報を設定

3. **ローカル開発サーバーの起動**
   ```bash
   npm run dev
   ```

4. **ビルド**
   ```bash
   npm run build
   ```

## 🚀 デプロイ

### Netlify Drop（推奨）

1. `npm run build` を実行
2. `dist` フォルダを https://app.netlify.com/drop にドラッグ&ドロップ

### GitHub連携

1. GitHubリポジトリにpush
2. Netlifyでリポジトリを連携
3. ビルド設定: `npm run build` / `dist`

## 🗄️ データベース構造

### tasks テーブル
- `id`: UUID (Primary Key)
- `user_id`: UUID (Foreign Key to auth.users)
- `tree_data`: JSONB (ツリーデータ)
- `team_data`: JSONB (チームデータ)
- `created_at`: TIMESTAMP
- `updated_at`: TIMESTAMP

## 🔐 セキュリティ

- Row Level Security (RLS) によるデータ分離
- 環境変数によるAPIキー管理
- HTTPS通信

## 🎨 技術スタック

- **フロントエンド**: React + Vite
- **スタイリング**: Tailwind CSS
- **認証**: Supabase Auth
- **データベース**: Supabase PostgreSQL
- **デプロイ**: Netlify
- **アイコン**: Lucide React

## 📊 プロジェクト構成

```
webapp/
├── src/
│   ├── App.jsx              # メインアプリケーション
│   ├── AuthModal.jsx        # 認証モーダル
│   ├── main.jsx             # エントリーポイント
│   ├── index.css            # スタイル
│   └── lib/
│       └── supabase.js      # Supabaseクライアント
├── dist/                    # ビルド成果物
├── supabase_schema.sql      # データベーススキーマ
├── COMPLETE_SETUP_GUIDE.md  # 完全セットアップガイド
├── .env.local.example       # 環境変数サンプル
├── package.json             # 依存関係
└── vite.config.js           # Vite設定
```

## 🐛 トラブルシューティング

### ログインボタンが表示されない
- Netlify環境変数が正しく設定されているか確認
- 再デプロイを実行
- ブラウザキャッシュをクリア

### データが保存されない
- Supabaseプロジェクトが有効か確認
- 環境変数が正しく設定されているか確認
- ブラウザコンソールでエラーを確認

## 📝 ライセンス

MIT License

## 👤 作成者

Kokiaibot

---

**最終更新**: 2026-01-05  
**バージョン**: 1.0.0 (Supabase統合版)
