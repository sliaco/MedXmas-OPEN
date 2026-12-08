import catalogue from './catalogue.json' with {type:'json'};
export const books=[...catalogue];
export const profiles=[{name:'知识结构建筑师',code:'ARCH',quote:'把散落的知识搭成结构，也把今年的努力搭成一束光。'},{name:'考前紧急抢救员',code:'ER',quote:'距离考试还有一晚？本局已为你开通绿色通道。'},{name:'咖啡能源工程师',code:'COF',quote:'以咖啡供能，以白大褂的梦想持续发电。'},{name:'医学情报局局长',code:'MIB',quote:'资料整齐归档，重点精准抵达。知识情报，由你掌握。'}];
export function totals(selected){const known=selected.filter(b=>Number.isInteger(b.pages)&&b.pages>0),pages=known.reduce((n,b)=>n+b.pages,0);return {pages,known:known.length,unknown:selected.length-known.length};}
