# 氣球排球 Test 6
測試基準 MG02 2cf6fd2 與整合分支 27df234。限定測試，不接正式帳號、成績或獎勵。
- 經典版每累積三次蠍子發球或接球觸發毒蠍突襲，單球至多一次。盾牌雙圈重合時按空白或點畫面防禦，成功送過網得 35% 集氣，未命中仍可移動接球。小V集氣預約不會被自動防禦消耗。
- play?level=classic&practice=defense 每次按「擊」練防禦，play?level=classic&practice=meteor 練流星殺球。練習與預覽不參與分榜。
- /play-first/?mock=1 為靜態模擬。後端測試使用專案根目錄 node labs/play-first/backend-test1/start-integration.mjs ./play-first。只用虛構玩家。驗分以雙方得分及每球回擊數核算，並未重播物理。
