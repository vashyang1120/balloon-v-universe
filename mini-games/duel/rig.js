// MG05: joint-space puppet, cut in reference pixel coordinates.
// Hat, scarf, hand + toy (one rigid grip), and weighted limbs have distinct pivots.
(()=>{
const outlines={
 hat:[135,6,584,228,'M244 220C112 182 123 53 241 83Q265 -24 360 35Q440 -16 455 109L468 138Q565 75 572 136Q570 194 468 222L455 186Q404 191 281 160Q252 167 244 220Z'],
 face:[235,145,480,330,'M245 218Q247 173 279 160Q364 169 457 186C510 329 242 386 245 218Z'],
 scarf:[90,240,385,362,'M299 307Q340 322 369 323Q392 359 348 351L304 332L264 325L258 322Q207 360 147 334Q176 336 204 310Q135 324 100 250Q125 286 188 264Q227 252 268 298Q276 288 299 307Z'],
 torso:[229,316,372,532,'M309 332L348 348Q318 397 305 450Q346 463 343 488L326 497Q318 533 278 514L264 486Q237 479 237 463Q238 443 261 444Q274 383 309 332Z'],
 rear:[20,470,300,778,'M260 484L288 505L223 582Q220 602 201 604L180 637Q218 638 186 676L164 704L174 735L172 757L29 767Q31 710 71 704L95 646Q94 596 140 617L171 581Q168 558 195 557Z'],
 front:[294,478,595,765,'M327 491L427 561Q447 561 447 583L473 621Q505 604 505 643L516 692Q580 676 583 745L423 744L430 699L410 659Q403 642 432 635L416 605Q399 604 398 583L305 516Z'],
 arm:[75,310,320,466,'M307 325L189 364Q160 354 158 381L116 421Q139 427 141 441L176 406Q191 411 202 391L293 352Z'],
 hand:[29,412,171,530,'M92 436Q91 410 127 427Q151 438 142 458Q177 499 147 498Q125 475 113 483Q99 488 101 509Q93 533 79 509L78 492Q66 523 52 505L51 491Q30 498 44 471Q61 448 92 436Z'],
 gun:[340,280,705,586,'M367 412Q378 381 390 375L410 369Q412 359 409 357Q396 335 420 325Q435 320 445 339Q453 330 505 333C515 278 564 282 575 332L636 332L653 343Q675 315 694 343Q706 369 676 377Q664 378 654 363Q645 380 578 377Q607 395 585 413L572 414L574 525Q574 544 555 548L556 565Q552 583 543 568L546 549Q528 546 527 525L528 415L515 416Q509 443 490 442Q488 467 468 466L459 477L439 491Q442 505 427 507L428 524Q421 536 417 524L420 506Q410 504 413 490Q393 489 379 480Q361 496 351 457Q345 407 367 412Z']
}
const blue={
 hat:'M249 220C106 186 126 47 242 82Q265 -23 360 35Q437 -13 451 106L469 138Q561 76 576 132Q577 192 473 221L459 184Q392 190 281 159Q253 169 249 220Z',
 face:'M250 218Q253 173 281 159Q393 176 459 184C523 333 247 393 250 218Z',
 scarf:'M296 304Q328 324 370 326Q386 361 346 350L306 333L259 326Q201 340 153 318L175 312Q125 304 100 278Q128 284 188 270Q221 258 270 300Q277 289 296 304Z',
 arm:'M303 323L155 376Q127 369 128 404L108 433L130 450L154 418Q176 425 179 405L294 359Z',
 hand:'M87 448Q84 417 126 442Q150 453 135 469Q174 503 144 510L116 489Q97 487 100 519Q92 539 78 522L73 506Q61 539 49 508Q30 500 49 476Q64 459 87 448Z',
 gun:'M363 414Q372 384 391 376L408 370Q414 361 409 355Q405 327 429 325Q443 325 451 338Q459 332 515 332C521 274 569 282 580 332L644 333L660 344Q681 316 701 341Q712 373 684 377Q671 379 659 365Q650 383 582 377Q619 414 582 416L580 525Q580 544 563 549L563 567Q555 582 551 569L553 549Q533 546 535 525L537 415L521 418Q511 445 498 442Q494 466 475 465L465 477L445 492Q446 505 431 507L433 523Q426 536 421 524L424 505Q415 503 418 491Q397 491 381 484Q368 498 356 460Q346 410 363 414Z'
}
function leather(g,x,y,front){
 g.save();g.translate(x,y);g.rotate(-.16)
 let k=g.createLinearGradient(-57,0,57,0);['#571e18','#ce6b26','#8e3819','#401522'].forEach((c,i)=>k.addColorStop(i/3,c))
 g.fillStyle=k;g.strokeStyle='#471825';g.lineWidth=5
 const shape=new Path2D('M-54 0 Q0 15 54 0 L31 119 Q0 159 -32 119Z')
 g.fill(shape);g.stroke(shape)
 if(front){
 g.strokeStyle='#ffbd5e';g.lineWidth=3;g.setLineDash([5,6]);g.stroke(shape);g.setLineDash([])
 g.fillStyle='#552122';g.fillRect(-51,9,102,19)
 g.fillStyle='#ffcf53';g.beginPath()
 for(let j=0;j<10;j++){let r=j%2?12:26;g.lineTo(Math.sin(j*pi/5)*r,60-Math.cos(j*pi/5)*r)}g.closePath();g.fill()
 }else{g.fillStyle='#301520';g.beginPath();g.ellipse(0,0,56,15,0,0,7);g.fill()}
 g.restore()
}
function finale(g,f,i,a,beat){
 let bow=ease((a-1910)/360),turn=ease((a-1520)/450)
 g.save();g.translate(310,470);g.scale(.68+.32*turn,1);g.translate(-310,-470)
 f.rear(g);f.front(g);f.torso(g)
 function shine(x,y,w,h,stops){
 let k=g.createRadialGradient(x-w*.44,y-h*.35,2,x,y,w*1.15)
 stops.forEach((c,j)=>k.addColorStop(j/(stops.length-1),c))
 g.fillStyle=k;g.beginPath();g.ellipse(x,y,w,h,0,0,7);g.fill()}
 const leatherColors=['#ffb652','#b65316','#5b1e12','#321022']
 const latex=i?['#a2ddff','#306fff','#131c86','#080d46']:['#ffb4a4','#fa2032','#a20e20','#57091c']
 shine(299,472,64,22,leatherColors);g.fillStyle='#763519';g.fillRect(210,465,61,21)
 g.save();g.translate(610,0);g.scale(-1,1)
 let tilt=-.12+.03*beat
 g.translate(303,337);g.rotate(tilt);g.translate(-303,-337);f.arm(g);f.hand(g);g.restore()
 g.save();g.translate(288,350);g.rotate(-.12);g.translate(-303,-337);f.arm(g);f.hand(g);g.restore()
 g.save();g.translate(-32,8+beat*3);f.scarf(g);g.restore()
 shine(308,238+9*bow,117,117,latex)
 g.save();g.translate(311,155+36*bow+3*beat);g.rotate(.11*bow-.045)
 let hat=new Path2D('M-145 7 Q-128 -152 -62 -121 Q-10 -91 44 -118 Q123 -159 141 7Z')
 let k=g.createLinearGradient(-146,0,145,0)
 ;['#69301b','#d88335','#aa511a','#552113','#f3933d'].forEach((c,j)=>k.addColorStop(j/4,c))
 g.fillStyle=k;g.fill(hat);g.strokeStyle='#ffce7e';g.lineWidth=4;g.stroke(hat)
 g.strokeStyle=i?'#2543b0':'#9c1123';g.lineWidth=29;g.stroke(new Path2D('M-132 -34 Q0 -4 132 -34'))
 let brim=new Path2D('M-221 -28 Q-219 -58 -161 -24 Q0 16 161 -24 Q219 -58 221 -28 Q214 78 0 67 Q-214 78 -221 -28')
 g.fillStyle=k;g.fill(brim);g.lineWidth=6;g.strokeStyle='#ffbd69';g.stroke(brim)
 g.restore()
 leather(g,209,471,false)
 g.save();g.translate(211,442);g.rotate(1.41);g.scale(.54,.54);g.translate(-426,-355)
 g.beginPath();g.rect(393,296,308,79);g.clip();f.gun(g);g.restore()
 g.strokeStyle=i?'#2544ac':'#ce1735';g.lineWidth=26;g.lineCap='round';g.beginPath();g.moveTo(209,441);g.lineTo(143,449);g.stroke()
 leather(g,209,471,true)
 if(a>2190&&a<2670){
 let r=sin((a-2190)/480*pi)*33;g.translate(486,183);g.rotate(a*.004);g.fillStyle='#fff9b1';g.beginPath()
 for(let j=0;j<8;j++){let z=j%2?r*.23:r;g.lineTo(z*Math.cos(j*pi/4),z*Math.sin(j*pi/4))}g.fill()}
 g.restore()
}

let sprites,ref,origin,old,events
function cut(img,i){
 const list={}
 for(let [key,[x,y,X,Y,d]] of Object.entries(outlines)){
 let cv=document.createElement('canvas');cv.width=X-x+18;cv.height=Y-y+18
 let a=cv.getContext('2d');a.translate(8-x,8-y)
 if(i&&!blue[key])a.translate(5,0)
 let P=new Path2D((i&&blue[key]||d)+(key==='gun'?' M451 378L512 378Q493 390 494 406Q477 405 471 425L465 415Q480 399 451 378Z':''))
 a.clip(P,'evenodd')
 if(i){if(!blue[key])a.translate(-5,0);a.translate(1671,0);a.scale(-1,1)}
 a.drawImage(img,0,0,1671,941)
 list[key]=ctx=>ctx.drawImage(cv,x-8,y-8)
 }
 return list
}
const sin=Math.sin,pi=Math.PI,clamp=x=>Math.max(0,Math.min(1,x)),ease=x=>clamp(x)**2*(3-2*clamp(x))
function paint(g,img,s,t){
 if(!img||!img.naturalWidth)return
 if(ref!==img){ref=img;sprites=[cut(img,0),cut(img,1)];old=null}
 if(!old||s.phase==='ready'&&old!=='ready'){origin=t;events=[0,0]}
 if(s.phase!==old){paint.since=t;old=s.phase}
 let age=t-paint.since; if(s.phase==="end"&&paint.lastWinner===s.winner)age+=3100; if(s.phase==="result")paint.lastWinner=s.winner
 for(let i=0;i<2;i++){
 let f=sprites[i],h=s.shots?.[i],shot=typeof h==='number',bad=h==='early'
 if(!shot&&!bad)events[i]=0
 else if(!events[i])events[i]=t
 let life=events[i]?t-events[i]:0,beat=sin(t*.004+i*1.8)
 let fake=s.phase==='fake'?sin(pi*clamp(age/400)):0
 let r=s.phase==='result'||s.phase==='end',win=r&&s.winner===i,lose=r&&!win&&s.winner!==-1
 let v=0,l=lose?ease((age-380)/450):0
 let flourish=win?ease((age-370)/250):0,spin=win?ease((age-460)/735):0,drop=win?ease((age-1195)/197):0,turn=win?ease((age-1480)/380):0
 let enter=ease((t-origin)/710),walk=sin((t-origin)*.023)*(1-enter)
 let hop=v*Math.abs(sin((age-400)*.005)),lift=shot?ease(life/135):0,recoil=shot?sin(pi*clamp((life-120)/280)):0
 let droop=bad?ease(life/460):0
 let j=4*beat-30*fake-22*recoil+18*droop+50*l
 let x=320-(1-enter)*560,y=765-22*Math.abs(walk)-60*hop
 let layer=(px,py,a,fn)=>{g.save();g.translate(px,py);g.rotate(a);g.translate(-px,-py);fn();g.restore()}
 g.save()
 if(i){g.translate(1672,0);g.scale(-1,1)}
 g.save();g.translate(x,761);g.scale(1,.085)
 let shade=g.createRadialGradient(0,0,0,0,0,265);shade.addColorStop(0,'#46152999');shade.addColorStop(1,'#41122100')
 g.fillStyle=shade;g.fillRect(-265,-265,530,530);g.restore()
 g.translate(x,y);g.scale(.84,.84);g.translate(-300,-765)
 if(turn>.5){finale(g,f,i,age,beat);g.restore();continue}
 if(turn){g.translate(310,0);g.scale(1-.67*turn,1);g.translate(-310,0)}
 layer(282,500,walk*.56-hop*.3,()=>f.rear(g));layer(320,500,-walk*.56+hop*.3,()=>f.front(g))
 layer(295,490,.016*beat-.08*fake-.115*recoil+.12*l,()=>{
 g.save();g.translate(0,j*.48)
 layer(303,337,.04*beat+.3*walk+.52*fake+1.04*v-.44*l,()=>{
 f.arm(g);layer(i?114:118,i?453:439,.1*beat+.37*fake,()=>f.hand(g))
 })
 f.torso(g)
 layer(327,315,.04*beat-.18*fake-.1*recoil+.1*l,()=>{
 g.save();g.translate(0,j*.26);g.fillStyle=i?'#142975':'#a80714';g.beginPath();g.ellipse(357,218,111,91,0,0,Math.PI*2);g.fill();f.face(g)
 g.translate(0,84*l-6*fake-6*hop);layer(335,140,.03*beat+.08*l-.06*fake,()=>f.hat(g));g.restore()
 })
 layer(323,332,.07*sin(t*.008+i),()=>f.scarf(g))
 // Wrist follows the elbow; the grip and the toy never separate.
 let wx=385+85*lift-20*recoil,wy=423+25*beat*(1-lift)*.25+40*droop-41*lift-31*fake-10*v
 wx+=(535-wx)*flourish-229*drop;wy+=(399-wy)*flourish+5*drop
 if(flourish){g.fillStyle='#7f3c17';g.fillRect(317,464,91,24);leather(g,412,474,drop<.15)}
 let ink=g.createLinearGradient(316,386,wx,386)
 ink.addColorStop(0,i?'#162178':'#90001a');ink.addColorStop(.32,i?'#436ff2':'#ff3541');ink.addColorStop(1,i?'#11256d':'#92000f')
 g.lineCap='round';g.strokeStyle=ink;g.lineWidth=34;g.beginPath();g.moveTo(334,350);g.quadraticCurveTo(312+65*lift,493+34*droop,wx,wy);g.stroke();g.save();g.translate(1,-3);g.strokeStyle=i?'#283aab':'#d71232';g.lineWidth=23;g.stroke();g.translate(1,-5);g.strokeStyle=i?'#658ffe':'#ff555e';g.lineWidth=8;g.stroke();g.translate(1,-1);g.lineWidth=2;g.strokeStyle='#fff9';g.stroke();g.restore()
 if(flourish>.01){
 let pivotX=wx+43,pivotY=wy-13
 let theta=2*pi*spin+1.49*ease((age-1030)/174)
 g.save();g.translate(pivotX,pivotY);g.rotate(theta)
 let scale=1-.32*ease((age-1010)/300);g.scale(scale,scale)
 if(spin>0&&spin<1){
 g.strokeStyle='#ffe29dc2';g.lineWidth=6;g.beginPath();g.arc(0,0,247,-1.7,-.32);g.stroke()
 g.lineWidth=3;g.beginPath();g.arc(0,0,219,-2.3,-.48);g.stroke()}
 g.translate(-425,-426)
 g.clip(new Path2D('M390 310L710 270L711 585L518 585L510 449L458 471L474 413L482 382L447 372L391 351Z'));f.gun(g)
 g.strokeStyle=ink;g.lineWidth=30;g.beginPath();g.moveTo(426,348);g.lineTo(426,490);g.stroke();g.restore()
 if(drop>=.15)leather(g,412,474,true)
 g.save();g.translate(pivotX,pivotY);g.rotate(.19*spin+.47*drop);g.translate(-425,-426)
 g.clip(new Path2D('M346 450L364 408L379 410Q376 370 408 369L447 368L469 396L470 478L428 489L354 486Z'));f.gun(g);g.restore()
 paint.tips[i]=paint.inv.transformPoint(g.getTransform().transformPoint(new DOMPoint(pivotX,pivotY)))
 return}
 g.translate(wx,wy);g.rotate((.63+.035*beat)*(1-lift)-.23*recoil-.21*fake+.37*droop-.27*v+.5*l)
 if(bad)g.scale(1-.32*droop,1-.15*droop)
 g.translate(-366,-445);f.gun(g)
 let m=g.getTransform(),pt=m.transformPoint(new DOMPoint(695,354))
 paint.tips[i]=paint.inv.transformPoint(pt)
 g.restore()
 })
 g.restore()
 }
}
paint.tips=[]
window.paintCowboys=(g,img,s,t)=>{paint.inv=g.getTransform().inverse();paint(g,img,s,t)}
window.paintCowboys.tips=paint.tips
})()
