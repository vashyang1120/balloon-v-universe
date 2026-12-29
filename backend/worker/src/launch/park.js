export const parkNames = { pop:"氣球碰碰樂", mole:"氣球打地鼠", volley:"氣球排球", duel:"氣球神槍手", spot:"小V找找島" };
const solo=["happy","classic"];
export const parkModes = {
 pop:solo,mole:solo,duel:["duo"],spot:[...solo,"duo"],
 volley:["solo2d","duo2d","solo3d","duo3d"].flatMap(k=>solo.map(m=>k+"_"+m))
};
const labels={happy:"歡樂",classic:"經典",duo:"雙人對戰",solo2d:"2D 單人",duo2d:"2D 雙人",solo3d:"3D 單人",duo3d:"3D 雙人"};
export const parkCatalog=Object.fromEntries(Object.entries(parkModes).map(([g,modes])=>[g,{
 name:parkNames[g],boards:modes.map(boardId=>({boardId,name:boardId.split("_").map(k=>labels[k]).join("・")}))
}]));
export const parkRules=Object.fromEntries(Object.entries(parkModes).map(([g,modes])=>[g,{
 schema:{mode:{type:"string",enum:modes,required:true},score:{type:"integer",min:0,max:1e9,required:true},side:{type:"integer",required:true,min:1,max:2}},
 check(d,t){
  if(d.side===2&&!d.mode.startsWith("duo"))return {status:"rejected",reasons:["invalid_side"]};
  const reasons=[];
  if(t.serverDurationMs<1500&&d.score>0)reasons.push("short_round");
  if(d.score>1000000)reasons.push("check_points");
  return {status:reasons.length?"pending_review":"accepted",reasons,boards:[{boardId:d.mode,score:d.score,extra:{mode:d.mode,side:d.side}}],challenge:{eligible:false}};
 }
}]));
