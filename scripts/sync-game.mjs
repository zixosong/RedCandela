import {copyFileSync,mkdirSync} from 'node:fs';
const names=['roster','new-cards','harbor','progression','adventure','game-actions','card-variants','expansion','expansion-catalog','expansion-effects'];
const output=new URL('../functions/shared/',import.meta.url);
mkdirSync(output,{recursive:true});
for(const name of names)copyFileSync(new URL('../public/arena/'+name+'.js',import.meta.url),new URL(name+'.js',output));
