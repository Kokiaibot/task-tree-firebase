# 🚀 Task Tree - 完全セットアップガイド

## 📋 概要

このガイドでは、データベース機能とログイン機能を統合したTask Treeの完全なセットアップ手順を説明します。

## ✅ 前提条件

- Supabaseプロジェクト: https://supabase.com/dashboard/project/teiajvhetkzjneuaccoq
- Netlifyアカウント: https://app.netlify.com/sites/kaleidoscopic-cocada-6ef70e

## 🔧 セットアップ手順

### ステップ1: Supabaseデータベースのセットアップ

1. **Supabase SQLエディターを開く**
   - URL: https://supabase.com/dashboard/project/teiajvhetkzjneuaccoq/sql/new
   
2. **SQLスキーマを実行**
   - プロジェクト内の `supabase_schema.sql` ファイルの内容をコピー
   - SQLエディターに貼り付け
   - 「Run」ボタンをクリック
   
3. **実行確認**
   - 「Success. No rows returned」が表示されたらOK
   - テーブル `tasks` が作成されます

### ステップ2: Netlify環境変数の設定

1. **環境変数ページを開く**
   - URL: https://app.netlify.com/sites/kaleidoscopic-cocada-6ef70e/configuration/env

2. **以下の環境変数を追加**

   **変数1: Supabase URL**
   ```
   Key: VITE_SUPABASE_URL
   Value: https://teiajvhetkzjneuaccoq.supabase.co
   Scopes: ✓ Production ✓ Deploy previews ✓ Branch deploys
   ```

   **変数2: Supabase Anon Key**
   ```
   Key: VITE_SUPABASE_ANON_KEY
   Value: sb_publishable_wzUnECcXBlHC4fb3C5Hy-A_ytUL0dHJ
   Scopes: ✓ Production ✓ Deploy previews ✓ Branch deploys
   ```

3. **保存**
   - 「Add」ボタンをクリックして各変数を保存

### ステップ3: プロジェクトのビルドとデプロイ

#### オプションA: ローカルでビルドしてNetlify Dropでデプロイ

1. **プロジェクトをダウンロード**
   - このディレクトリ全体をダウンロード

2. **依存関係のインストール**
   ```bash
   npm install
   ```

3. **ビルド**
   ```bash
   npm run build
   ```

4. **Netlify Dropでデプロイ**
   - Netlify Deploysページを開く: https://app.netlify.com/sites/kaleidoscopic-cocada-6ef70e/deploys
   - `dist` フォルダをドラッグ＆ドロップ
   - 約30秒で完了

#### オプションB: GitHubと連携して自動デプロイ

1. **GitHubリポジトリにpush**
   ```bash
   git init
   git add .
   git commit -m "Add Supabase authentication"
   git remote add origin https://github.com/Kokiaibot/task-tree.git
   git push -u origin main
   ```

2. **Netlifyとgithubを連携**
   - Netlify Site Settings → Build & deploy → Continuous deployment
   - 「Link repository」をクリック
   - リポジトリを選択

3. **ビルド設定**
   ```
   Build command: npm run build
   Publish directory: dist
   Branch: main
   ```

### ステップ4: 動作確認

1. **デプロイ完了を確認**
   - Netlify Deploysページで「Published」が表示されたらOK

2. **アプリを開く**
   - URL: https://kaleidoscopic-cocada-6ef70e.netlify.app

3. **ログイン機能の確認**
   - ヘッダー右側に「ログイン」ボタンが表示されることを確認
   - クリックしてログイン/サインアップモーダルが開くことを確認

4. **データベース機能の確認**
   - ログイン後、タスクを作成
   - 別のブラウザ/デバイスでログインして、データが同期されることを確認

## 🎯 機能一覧

### 認証機能
- ✅ メールアドレス + パスワードでのサインアップ/ログイン
- ✅ Googleアカウントでのログイン（オプション）
- ✅ セッション管理（自動ログイン保持）
- ✅ ログアウト機能

### データベース機能
- ✅ クラウドデータベース（Supabase PostgreSQL）
- ✅ ユーザーごとのデータ分離（Row Level Security）
- ✅ 自動保存（1秒ごと）
- ✅ 複数デバイス間のデータ同期

### ローカルモード
- ✅ 環境変数未設定時は localStorage を使用
- ✅ オフラインでも動作

## 🔐 セキュリティ

- **Row Level Security (RLS)**: ユーザーは自分のデータのみアクセス可能
- **環境変数**: APIキーは環境変数で管理
- **HTTPS**: すべての通信は暗号化

## 🎨 Googleログインの有効化（オプション）

1. **Supabase Authentication設定**
   - URL: https://supabase.com/dashboard/project/teiajvhetkzjneuaccoq/auth/providers
   - Google Providerを有効化

2. **Google Cloud Consoleでプロジェクト作成**
   - URL: https://console.cloud.google.com/
   - OAuth 2.0 クライアントIDを作成
   - 承認済みリダイレクトURI: `https://teiajvhetkzjneuaccoq.supabase.co/auth/v1/callback`

3. **SupabaseにGoogle認証情報を設定**
   - Client IDとClient Secretを入力

## 📊 データ構造

### tasks テーブル
```sql
id          UUID      (Primary Key)
user_id     UUID      (Foreign Key to auth.users)
tree_data   JSONB     (ツリーデータ)
team_data   JSONB     (チームデータ)
created_at  TIMESTAMP (作成日時)
updated_at  TIMESTAMP (更新日時)
```

## 🐛 トラブルシューティング

### ログインボタンが表示されない
1. Netlify環境変数が正しく設定されているか確認
2. 再デプロイを実行
3. ブラウザキャッシュをクリア（Ctrl+Shift+R）

### SQL実行エラー
既存のテーブルがある場合は、以下を先に実行：
```sql
DROP TABLE IF EXISTS tasks CASCADE;
```

### デプロイ失敗
1. Netlifyビルドログを確認
2. ローカルで `npm run build` が成功するか確認
3. 環境変数の Key/Value に誤字がないか確認

## 📞 サポート

問題が発生した場合は、以下を確認してください：
- Supabaseプロジェクトが有効か
- Netlify環境変数が正しく設定されているか
- ブラウザコンソールにエラーが表示されていないか

## 🎉 完成！

すべてのステップが完了すると、以下の機能が使えるようになります：

- ✅ ログイン/サインアップ
- ✅ データベースへの自動保存
- ✅ 複数デバイス間の同期
- ✅ セキュアなデータ管理

---

**アプリURL**: https://kaleidoscopic-cocada-6ef70e.netlify.app  
**GitHub**: https://github.com/Kokiaibot/task-tree  
**Supabase**: https://supabase.com/dashboard/project/teiajvhetkzjneuaccoq
