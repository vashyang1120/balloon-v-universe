/* Mini Park T2. Only run inside the explicit lobby sandbox. */
(function () {
  "use strict";
  if (!window.PlayerStore || !window.PlayerStore.sandbox ||
      !["t1","t2"].includes(new URLSearchParams(location.search).get("miniPark"))) return;
  const trial2 = new URLSearchParams(location.search).get("miniPark") === "t2";
  const map = document.getElementById("mapStage");
  if (!map) return;
  const gate = document.createElement("button");
  gate.type = "button";
  gate.id = "miniParkGate";
  gate.textContent = "🎡 迷你遊樂園";
  gate.setAttribute("aria-haspopup", "dialog");
  const dialog = document.createElement("dialog");
  dialog.id = "miniParkPicker";
  dialog.setAttribute("aria-labelledby", "miniParkHeading");
  dialog.innerHTML = '<h2 id="miniParkHeading">🎡 迷你遊樂園</h2>' +
    '<p id="miniParkVisitor"></p><nav aria-label="選擇遊戲"></nav>' +
    '<small>在新分頁試玩，關閉分頁就能回大廳。測試分數只留在遊戲分頁，不計入正式榜。</small>' +
    '<form method="dialog"><button>回到大廳</button></form>';
  const style = document.createElement("style");
  style.textContent = `
    #miniParkGate {display:none;position:absolute;top:3%;left:2%;z-index:20;border:3px solid white;
      padding:.55em 1em;border-radius:3em;background:#6638bf;color:white;box-shadow:0 4px #392779;
      font:bold clamp(14px,2vmin,22px) system-ui;cursor:pointer;min-height:44px}
    body.lobby-ready:not(.is-guarded) #miniParkGate {display:block}
    #miniParkPicker {width:min(90vw,560px);max-height:90dvh;overflow:auto;box-sizing:border-box;
      background:#fff9ea;border:5px solid white;border-radius:24px;text-align:center;color:#312464;
      padding:clamp(12px,3vmin,28px);font:700 16px/1.45 system-ui}
    #miniParkPicker::backdrop {background:#172458a8}
    #miniParkPicker h2,#miniParkPicker p{margin:0 0 .55em}
    #miniParkPicker nav {display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;margin:14px 0}
    #miniParkPicker a,#miniParkPicker button {display:grid;place-items:center;min-height:46px;
      border:0;padding:6px;border-radius:16px;background:#5145be;color:white;
      text-decoration:none;font:inherit;cursor:pointer}
    #miniParkPicker a:nth-child(even){background:#006b92}
    #miniParkPicker a:last-child{background:#af3264}
    #miniParkPicker button {margin:14px auto 0;padding:0 24px;background:#e6e6ff;color:#302462}
  `;
  const games = [[6,"氣球碰碰樂"],[7,"氣球打地鼠"],[8,"氣球排球"],[9,"氣球神槍手"],[10,"小V找找島"],[null,"全部遊戲"]];
  for (const [id,label] of games) {
    const link = document.createElement("a");
    const url = new URL("https://balloon-v-play-five.sunlitgnat34.chatgpt.site/event23/");
    url.searchParams.set("from","lobby-t1");
    if (id !== null) url.searchParams.set("game",String(id));
    link.href = url.href;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.textContent = label;
    dialog.querySelector("nav").append(link);
  }
  if (trial2) {
    dialog.querySelector("small").textContent="同分頁切換，按「回大廳」返回。測試榜不會發放 V 幣。";
    dialog.querySelectorAll("a").forEach(link=>{
      const game = new URL(link.href).searchParams.get("game");
      const local = new URL("labs/park/event23/index.html?sandbox=1&from=lobby-t2",location.href);
      if (game) local.searchParams.set("game", game);
      link.href=local.href;
      link.target="_self";
      link.onclick=e=>{
        e.preventDefault();
        if(window.BalloonUniverse.isPlayerLoading())return;
        const player=window.BalloonUniverse.getPlayer();
        if(player)sessionStorage.setItem('park.t2.player', player.playerId);
        else sessionStorage.removeItem('park.t2.player');
        location.assign(local.href);
      };
    });
  }
  gate.onclick = function () {
    const player = window.BalloonUniverse.getPlayer();
    dialog.querySelector("p").textContent = (player && player.id ? "大廳玩家 " + player.id : "歡迎訪客") +
      (trial2 && player ? " · 沿用大廳測試身分" : " · 本次以訪客試玩");
    dialog.showModal();
  };
  dialog.onclose = () => gate.focus();
  document.head.append(style);
  document.body.append(dialog);
  map.append(gate);
})();
