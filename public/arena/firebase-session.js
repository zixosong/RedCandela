const sdk='https://www.gstatic.com/firebasejs/12.6.0/';
let connection;
function connect(){
 return connection??=(async()=>{
  let config;
  try{
   const response=await fetch('/__/firebase/init.json',{signal:AbortSignal.timeout(3500)});
   if(!response.ok)return null;
   config=await response.json();
  }catch{return null}
  if(!config?.apiKey||!config.projectId)return null;
  const [app,auth]=await Promise.all([import(sdk+'firebase-app.js'),import(sdk+'firebase-auth.js')]);
  return {auth,sdk:auth.getAuth(app.initializeApp({...config,authDomain:location.host}))};
 })().catch(()=>null);
}
export async function observeSession(callback){
 const platform=await connect();
 if(!platform){callback(null,false);return}
 platform.auth.onAuthStateChanged(platform.sdk,user=>callback(user,true));
 void platform.auth.getRedirectResult(platform.sdk).catch(()=>{});
}
export async function signIn(){
 const platform=await connect();
 if(!platform)throw Error('firebase-configuration');
 const provider=new platform.auth.GoogleAuthProvider();
 provider.setCustomParameters({prompt:'select_account'});
 try{await platform.auth.signInWithPopup(platform.sdk,provider)}
 catch(e){
  if(e.code!=='auth/popup-blocked'&&e.code!=='auth/operation-not-supported-in-this-environment')throw e;
  await platform.auth.signInWithRedirect(platform.sdk,provider);
 }
}
export async function signOut(){
 const platform=await connect();
 if(platform)await platform.auth.signOut(platform.sdk);
}
export async function gameRequest(user,cmd,data={}){
 const response=await fetch('/api/game',{
  method:'POST',
  headers:{'Content-Type':'application/json',Authorization:'Bearer '+await user.getIdToken()},
  body:JSON.stringify({cmd,data}),
  signal:AbortSignal.timeout(28000)
 });
 const result=await response.json();
 if(!response.ok||result.error)throw Error(result.error??'server');
 return result;
}
