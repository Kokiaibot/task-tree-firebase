# 🚀 Task Tree - クイックデプロイメントガイド

## 📦 ダウンロード

以下のいずれかをダウンロードしてください：

### オプションA: ビルド済み（推奨）
**即時デプロイ可能なdistフォルダ**
```
https://www.genspark.ai/api/files/s/b0HGbZnC
```
- ファイル名: `task-tree-dist-final.tar.gz`
- サイズ: 約120KB
- 内容: ビルド済みのHTML/CSS/JS

### オプションB: 完全版（カスタマイズ可能）
**ソースコード + ドキュメント**
```
https://www.genspark.ai/api/files/s/4ZJ6aJcV
```
- ファイル名: `task-tree-complete-final.tar.gz`
- サイズ: 約206KB
- 内容: ソースコード + ビルド設定

---

## ⚡ 3ステップでデプロイ

### ステップ1: Supabase SQLの実行

1. **SQLエディターを開く**
   ```
   https://supabase.com/dashboard/project/teiajvhetkzjneuaccoq/sql/new
   ```

2. **SQLをコピー＆ペースト**
   
   以下のSQLをコピーして、SQLエディターに貼り付け、「Run」をクリック：

   ```sql
   -- Task Tree Database Schema
   CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

   CREATE TABLE IF NOT EXISTS tasks (
     id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
     user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
     tree_data JSONB NOT NULL DEFAULT '[]'::jsonb,
     team_data JSONB NOT NULL DEFAULT '[]'::jsonb,
     created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
     updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
     UNIQUE(user_id)
   );

   CREATE INDEX IF NOT EXISTS idx_tasks_user_id ON tasks(user_id);
   CREATE INDEX IF NOT EXISTS idx_tasks_updated_at ON tasks(updated_at DESC);

   ALTER TABLE tasks ENABLE ROW LEVEL SECURITY;

   CREATE POLICY "Users can view own tasks"
     ON tasks FOR SELECT
     USING (auth.uid() = user_id);

   CREATE POLICY "Users can insert own tasks"
     ON tasks FOR INSERT
     WITH CHECK (auth.uid() = user_id);

   CREATE POLICY "Users can update own tasks"
     ON tasks FOR UPDATE
     USING (auth.uid() = user_id)
     WITH CHECK (auth.uid() = user_id);

   CREATE POLICY "Users can delete own tasks"
     ON tasks FOR DELETE
     USING (auth.uid() = user_id);

   CREATE OR REPLACE FUNCTION update_updated_at_column()
   RETURNS TRIGGER AS $$
   BEGIN
     NEW.updated_at = timezone('utc'::text, now());
     RETURN NEW;
   END;
   $$ language 'plpgsql';

   CREATE TRIGGER update_tasks_updated_at
     BEFORE UPDATE ON tasks
     FOR EACH ROW
     EXECUTE PROCEDURE update_updated_at_column();

   GRANT ALL ON tasks TO authenticated;
   GRANT ALL ON tasks TO service_role;
   ```

3. **実行確認**
   - 「Success. No rows returned」が表示されればOK ✅

---

### ステップ2: Netlify環境変数の設定

1. **環境変数ページを開く**
   ```
   https://app.netlify.com/sites/kaleidoscopic-cocada-6ef70e/configuration/env
   ```

2. **変数を追加（2つ）**

   **変数1:**
   ```
   Key:    VITE_SUPABASE_URL
   Value:  https://teiajvhetkzjneuaccoq.supabase.co
   Scopes: ✓ Production ✓ Deploy previews ✓ Branch deploys
   ```

   **変数2:**
   ```
   Key:    VITE_SUPABASE_ANON_KEY
   Value:  sb_publishable_wzUnECcXBlHC4fb3C5Hy-A_ytUL0dHJ
   Scopes: ✓ Production ✓ Deploy previews ✓ Branch deploys
   ```

3. **保存**
   - 各変数の「Add」ボタンをクリック

---

### ステップ3: デプロイ

#### 方法A: Netlify Drop（超簡単）

1. **ダウンロードしたファイルを解凍**
   - Windows: 7-Zipで2回解凍
   - Mac/Linux: `tar -xzf task-tree-dist-final.tar.gz`

2. **distフォルダをドラッグ＆ドロップ**
   ```
   https://app.netlify.com/sites/kaleidoscopic-cocada-6ef70e/deploys
   ```
   - `dist` フォルダ全体をドラッグ＆ドロップ
   - 約30秒で完了 ⏱️

#### 方法B: GitHub連携（自動デプロイ）

1. **完全版をダウンロード＆解凍**
2. **GitHubにpush**
   ```bash
   cd webapp
   git remote add origin https://github.com/Kokiaibot/task-tree.git
   git push -u origin main
   ```
3. **Netlifyで連携**
   - Site Settings → Build & deploy → Link repository
   - ビルド設定: `npm run build` / `dist`

---

## ✅ 動作確認

1. **デプロイ完了を確認**
   - Netlify Deploysで「Published」が表示されたらOK

2. **アプリを開く**
   ```
   https://kaleidoscopic-cocada-6ef70e.netlify.app
   ```

3. **ログイン機能を確認**
   - ヘッダー右側の「ログイン」ボタンをクリック
   - モーダルが開くことを確認 ✅

4. **サインアップしてテスト**
   - メールアドレスとパスワードでサインアップ
   - 確認メールが届く
   - ログインしてタスクを作成
   - データが保存されることを確認

---

## 🎉 完成！

すべての機能が動作します：

- ✅ ログイン/サインアップ（メール or Google）
- ✅ データベースへの自動保存
- ✅ 複数デバイス間の同期
- ✅ オフライン対応（localStorageフォールバック）

---

## ❓ トラブルシューティング

### ログインボタンが表示されない
→ Netlify環境変数を確認 & 再デプロイ & ブラウザキャッシュクリア

### SQL実行エラー
→ すでにテーブルが存在する場合: `DROP TABLE IF EXISTS tasks CASCADE;` を先に実行

### デプロイ失敗
→ Netlifyビルドログを確認 & 環境変数のスペルミスがないか確認

---

## 📚 詳細ドキュメント

さらに詳しい情報は、完全版に含まれるドキュメントを参照：
- `COMPLETE_SETUP_GUIDE.md` - 完全セットアップガイド
- `README.md` - プロジェクト概要
- `supabase_schema.sql` - データベーススキーマ

---

## 🌐 URL一覧

| 項目 | URL |
|------|-----|
| 本番アプリ | https://kaleidoscopic-cocada-6ef70e.netlify.app |
| Netlifyダッシュボード | https://app.netlify.com/sites/kaleidoscopic-cocada-6ef70e |
| Supabaseプロジェクト | https://supabase.com/dashboard/project/teiajvhetkzjneuaccoq |
| GitHub | https://github.com/Kokiaibot/task-tree |

---

**所要時間**: 合計 5-10分  
**最終更新**: 2026-01-05
