# Admin 2.0 唯讀發布檢核

正式 Cloudflare Builds 使用 main、backend/worker 與 npm run verify。部署前先確認 PR 的最新 Worker 測試及 staging 建置檢查。正式 Google 登入沿用現有 Firebase 專案，舊管理入口保留。

指定版本部署後，才在現有 Worker 啟用 ADMIN_READONLY_PREVIEW=on 並核對同來源前端。驗收需確認管理員登入、正式資料讀取、未登入拒絕和預覽路由拒絕非 GET 操作。預覽資料無需遷移。遇到問題先停用開關，再回滾 Worker 版本。隔離測試的寫入操作使用 staging。
