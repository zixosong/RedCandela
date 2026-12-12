export const whole=(value,min,max)=>Number.isSafeInteger(value)&&value>=min&&value<=max;
export const uidLike=value=>typeof value==='string'&&/^[A-Za-z0-9_-]{1,128}$/.test(value);
export const idLike=value=>typeof value==='string'&&/^[a-zA-Z0-9-]{12,64}$/.test(value);
export const nicknameKey=name=>name.normalize('NFKC').toLowerCase().slice(0,24);
export const marketFee=price=>Math.floor(price*.05);
export const safeBalance=(old,delta)=>Math.max(0,Math.min(2e9,old+delta));
export function administrator(token,env={}){
 const email=(env.ADMIN_EMAIL||'zixoson@gmail.com').toLowerCase();
 return token.email_verified===true&&token.firebase?.sign_in_provider==='google.com'&&
  token.email?.toLowerCase()===email&&(!env.ADMIN_UID||token.uid===env.ADMIN_UID);
}
export function canRematch(player,opponent,now){
 const history=player.matchHistory??[];
 const recent=history[0];
 if(recent?.uid===opponent&&recent.streak>=2&&now-recent.at<120000)return false;
 return !history.some((item,i)=>i>0&&item.uid===opponent&&now-item.at<45000);
}
export function recordMatch(player,opponent,now){
 const history=player.matchHistory??[],last=history[0];
 return [{uid:opponent,at:now,streak:last?.uid===opponent&&now-last.at<120000?last.streak+1:1},
  ...history.filter(item=>item.uid!==opponent)].slice(0,8);
}
export function reverseBattle(result){
 const reverse=arr=>[arr[1],arr[0]];
 return {...result,winner:result.winner<0?-1:1-result.winner,teams:reverse(result.teams),
  events:result.events.map(e=>({...e,side:1-e.side,active:reverse(e.active),hp:reverse(e.hp),hpBefore:reverse(e.hpBefore),shield:reverse(e.shield)}))};
}
