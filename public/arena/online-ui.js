import {variant,variants,starColors,freeCopies} from './card-variants.js';

export function makeOnlineUI({t,tr,esc,num,btn,state,session,heading,rankMarkup,rankLabel}){
 const formatCard=id=>{
  const c=variant(id);
  return c?esc(tr(c.name))+' '+rankLabel(c.stars)+' · #'+c.id:'';
 };
 const poster=id=>{
  const c=variant(id);
  return c?'<span class="market-card" style="--grade:'+starColors[c.stars]+'"><img src="arena/'+c.art+'" alt="" loading="lazy"><b>'+esc(tr(c.name))+'</b><small>'+rankMarkup(c.stars)+'</small></span>':'';
 };
 const ownedOptions=()=>Object.keys(state.cards).map(Number).filter(id=>freeCopies(state,id)>0).map(id=>
  '<option value="'+id+'">'+formatCard(id)+' ×'+freeCopies(state,id)+'</option>').join('');
 const playerRow=(p,actions)=>'<article class="online-person">'+poster(p.featured)+'<div><h3>'+esc(p.name)+'</h3><p>'+esc(p.motto??'')+'</p><small>'+esc(p.uid)+'</small><div class="row">'+actions+'</div></div></article>';
 const locked=()=>'<p class="online-note">'+t(session().ready?'onlineLoginHint':'firebaseHint')+'</p>'+btn('login',t('googleLogin'),{art:21,cls:'primary'});
 function profile(data){
  const {user}=session();
  if(!user)return '<section class="social"><h2>'+t('community')+'</h2>'+locked()+'</section>';
  const friends=data?.friends??[],people=data?.players??[];
  return '<section class="social"><h2>'+t('community')+'</h2><p>'+esc(user.displayName??'')+' · <small>'+esc(user.uid)+'</small></p><div class="row">'+btn('logout',t('logout'))+
   btn('friends-refresh',t('refresh'))+btn('rankings',t('leaderboard'))+'</div><form id="players-search" class="community-search"><input name="q" placeholder="'+t('playerSearch')+'" aria-label="'+t('playerSearch')+'" maxlength="24" required><button class="btn">'+t('lookUp')+'</button></form>'+
   (people.length?'<div class="community-list">'+people.map(p=>playerRow(p,btn('friend-add',t('cloud-add'),{k:p.uid}))).join('')+'</div>':'')+
   (data?.leaders?'<h3>'+t('leaderboard')+'</h3><ol class="leader-list">'+data.leaders.map(p=>'<li>'+esc(p.name)+' · '+num(p.progress)+'</li>').join('')+'</ol>':'')+
   '<h3>'+t('friends')+'</h3>'+ (friends.length?'<div class="community-list">'+friends.map(p=>playerRow(p,
    (p.status==='received'?btn('friend-accept',t('cloud-accept'),{k:p.uid}):p.status==='friend'?
     btn('friend-play',t('invite'),{k:p.uid,art:21})+btn('friend-trade',t('directTrade'),{k:p.uid,art:18}):'<small>'+t('requestSent')+'</small>')+
    btn('friend-delete',t('cloud-remove'),{k:p.uid}))).join('')+'</div>':'<p>'+t('noPlayers')+'</p>')+'</section>';
 }
 function market(data,selected,tradeTarget){
  const {user}=session();
  if(!user)return heading('market')+locked();
  const listings=data?.listings??[],offers=data?.offers??[];
  return heading('market',t('marketHint'))+'<form id="market-search" class="community-search"><input name="card" list="market-cards" placeholder="'+t('marketSearch')+'" aria-label="'+t('marketSearch')+'" value="'+(selected===null?'':formatCard(selected))+'"><button class="btn">'+t('lookUp')+'</button>'+btn('market-all',t('all'))+btn('market-refresh',t('refresh'))+'</form>'+
   '<datalist id="market-cards">'+variants.map(c=>'<option value="'+formatCard(c.id)+'"></option>').join('')+'</datalist>'+
   (selected===null?'':'<section class="market-history"><h2>'+formatCard(selected)+'</h2><p>'+t('saleHistory')+'</p><canvas id="market-chart" role="img" aria-label="'+t('saleHistory')+'"></canvas></section>')+
   '<div class="market-exchange"><section><h2>'+t('listings')+'</h2><div class="market-listings">'+(listings.length?listings.map(x=>'<article>'+poster(x.cardId)+'<div><h3>'+num(x.price)+' '+t('gold')+' · ×'+num(x.qty)+'</h3><p>'+esc(x.sellerName)+' · '+num(Math.round(x.price/x.qty))+' '+t('each')+'</p>'+(session().admin?'<small>'+esc(x.id)+'</small>':'')+
   (user.uid===x.seller?btn('market-cancel',t('cancel'),{k:x.id}):btn('market-buy',t('buy'),{k:x.id,art:18}))+'</div></article>').join(''):'<p>'+t('noListings')+'</p>')+'</div>'+(data?.cursor?btn('market-more',t('moreCards'),{art:18}):'')+'</section>'+
   '<section><h2>'+t('sellCard')+'</h2><form id="market-post" class="online-form"><label>'+t('inventory')+'<select name="card" required><option value="">'+t('chooseCard')+'</option>'+ownedOptions()+'</select></label><label>'+t('quantity')+'<input type="number" name="qty" value="1" min="1" max="100" required></label><label>'+t('totalPrice')+'<input name="price" type="number" min="10" max="100000000" required></label><button class="btn primary">'+t('sellCard')+'</button></form>'+
   '<h2>'+t('directTrade')+'</h2>'+(tradeTarget?'<form id="trade-post" class="online-form"><input name="uid" type="hidden" value="'+esc(tradeTarget.uid)+'"><p>'+esc(tradeTarget.name)+'</p><label>'+t('giveCard')+'<select name="give" required><option value="">'+t('chooseCard')+'</option>'+ownedOptions()+'</select></label><label>'+t('quantity')+'<input name="qty" type="number" min="1" max="100" value="1" required></label><label>'+t('wantCard')+'<input name="want" list="market-cards" required></label><label>'+t('quantity')+'<input name="wanted" type="number" min="1" max="100" value="1" required></label><button class="btn">'+t('directTrade')+'</button></form>':
   '<p>'+t('tradeHint')+'</p>')+
   '<div class="trade-list">'+offers.map(o=>'<article><h3>'+esc(o.senderName)+' → '+esc(o.receiverName)+'</h3><p>'+formatCard(o.give)+' ×'+o.qty+' ↔ '+formatCard(o.want)+' ×'+o.wanted+'</p><div class="row">'+
   (o.receiver===user.uid?btn('trade-accept',t('confirm'),{k:o.id,art:18}):'')+btn('trade-cancel',t('cancel'),{k:o.id})+'</div></article>').join('')+'</div></section></div>';
 }
 function match(waiting){
  return heading('match',t('matchHint'))+(session().user?'<div class="match-hall">'+
   '<img src="arena/design/versus-mark.webp" alt=""><p role="status">'+t(waiting?'matching':'matchReady')+'</p>'+
   btn(waiting?'match-stop':'match-start',t(waiting?'cancel':'findOpponent'),{art:22,cls:'primary'})+'</div>':locked());
 }
 function admin(){
  return heading('admin')+(session().admin?'<form id="admin-controls" class="online-form admin-form">'+
  '<label>UID<input name="uid" maxlength="128" value="'+esc(session().user.uid)+'" required></label><label>'+t('adminAction')+'<select name="kind">'+
  ['read','currency','card','level','progress','ban','unban','market-remove','trade-remove'].map(k=>'<option value="'+k+'">'+t('admin_'+k)+'</option>').join('')+
  '</select></label><label>'+t('gold')+' / '+t('gem')+' / '+t('ink')+'<select name="field">'+['gold','gem','ink'].map(k=>'<option value="'+k+'">'+t(k)+'</option>').join('')+
  '</select></label><label>'+t('adminCard')+'<input name="id" type="number" min="0" max="1799" value="0"></label>'+
  '<label>'+t('adminAmount')+'<input name="amount" type="number" value="0"></label><label>'+t('orderId')+'<input name="order" maxlength="64"></label><label>'+t('story')+'<input name="story" type="number" min="0" max="64" value="0"></label>'+
  '<label>'+t('tower')+'<input name="tower" type="number" min="0" max="100" value="0"></label><button class="btn primary">'+t('confirm')+'</button><output id="admin-output" aria-live="polite"></output></form>':locked());
 }
 return {profile,market,match,admin};
}

export function drawMarketChart(canvas,history,label){
 if(!canvas)return;
 const ctx=canvas.getContext('2d'),bounds=canvas.getBoundingClientRect(),ratio=Math.min(devicePixelRatio||1,2);
 const w=Math.max(180,bounds.width),h=174;
 canvas.width=w*ratio;canvas.height=h*ratio;ctx.scale(ratio,ratio);
 ctx.font='13px system-ui';ctx.fillStyle='#f5cfaa';ctx.strokeStyle='rgba(231,179,129,.25)';ctx.lineWidth=1;
 const points=history?.map(trade=>trade.price/trade.qty)??[];
 if(!points.length){ctx.fillText(label,15,32);return}
 const min=Math.floor(Math.min(...points)*.94),max=Math.max(min+1,Math.ceil(Math.max(...points)*1.06));
 for(let i=0;i<=3;i++){
  const y=16+(h-40)*i/3;ctx.beginPath();ctx.moveTo(52,y);ctx.lineTo(w-12,y);ctx.stroke();
  ctx.fillText(Math.round(max-(max-min)*i/3).toLocaleString(),3,y+4);
 }
 const coords=points.map((price,i)=>[points.length===1?(w+45)/2:54+(w-70)*i/(points.length-1),16+(h-40)*(max-price)/(max-min)]);
 ctx.strokeStyle='#8ce7bc';ctx.lineWidth=2;
 ctx.beginPath();coords.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.stroke();
 ctx.fillStyle='#ffdd9b';for(const [x,y] of coords){ctx.beginPath();ctx.arc(x,y,3,0,Math.PI*2);ctx.fill()}
}
