import {series,koreanReferences} from './expansion-catalog.js';
import {createEffect} from './expansion-effects.js';

// Higher packs combine headliners from across franchises; they are gameplay
// progression tiers. Catalog ordering stays stable for saves and deck codes.
const rankOrder=[
 [9,15,16,22,21,11,7,8,17,12,13,6,20,5,4,19,18,3,2,14,10,1,0],
 [0,1,16,22,2,19,18,20,13,17,12,10,14,9,11,21,15,3,8,6,7,5,4],
 [20,18,0,6,17,5,7,15,11,8,12,19,21,13,2,22,3,9,10,4,14,16,1],
 [19,22,20,21,3,7,5,2,4,6,9,8,0,1,10,11,13,14,16,17,15,18,12],
 [22,21,6,8,20,18,3,19,7,12,11,0,1,2,17,15,4,5,16,13,14,10,9],
 [19,20,22,0,16,17,18,1,3,2,13,14,15,8,7,21,4,6,5,9,10,11,12],
 [21,22,4,0,2,3,17,7,8,5,20,18,19,13,6,10,11,12,9,14,15,16,1],
 [18,21,0,1,2,20,16,19,11,3,6,8,4,7,9,10,17,12,15,13,5,14,22],
 [0,11,10,1,13,12,14,15,3,2,9,4,7,8,16,5,6,20,19,18,17,22,21],
 [22,21,1,2,0,3,19,9,17,16,7,8,14,20,4,6,12,11,10,13,5,15,18],
 [16,17,3,0,1,2,15,18,19,20,21,5,14,12,11,10,22,8,6,7,9,13,4],
 [2,15,20,14,0,1,22,21,13,6,12,8,7,16,4,5,17,18,19,9,11,10,3],
];
const denominatorBands=[
  [670,3510],
  [8400,72000],
  [125000,2450000],
  [900000,260000000],
];
const distribution=[0,0,0,0];

export const additions=series.flatMap(([seriesKo,seriesEn,lines],atlas)=>lines.trim().split('\n').map((line,cell)=>{
 const [reference,ko,en,roleCode]=line.split('|').map(field=>field.trim());
 const rank=rankOrder[atlas].indexOf(cell);
 const pack=rank<5?3:rank<11?2:rank<17?1:0;
 const id=24+atlas*23+cell;
 const rollIndex=distribution[pack]++;
 const [base,spread]=denominatorBands[pack];
 // Vary the spacing between cards while keeping the denominator unique.
 const n=base+Math.round(spread*(rollIndex/73)**2)+rollIndex*7;
 const attack=roleCode==='A';
 const body=cell%5;
 const atk=(attack?110:72)+pack*(attack?24:20)+body*4+(22-rank)%5;
 const hp=(attack?383:280)+pack*(attack?63:49)+(4-body)*12+(22-rank)%13;
 return {id,pack,role:attack?'attack':'support',name:[ko,en],n,atk,hp,trait:'guest-'+id,
    series:[seriesKo,seriesEn],references:[koreanReferences[atlas][cell],reference],atlas,cell,art:'images/'+id+'.webp'};
}));
export const expansionLabels=Object.fromEntries(additions.map(card=>[card.trait,createEffect(card).namedLabel]));
export const expansionEffects=Object.fromEntries(additions.map(card=>[card.trait,createEffect(card)]));
