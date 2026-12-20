import{c as s}from"./createLucideIcon-DI4aywpr.js";import{G as o,L as a,M as i,S as n,O as l,Y as r,P as m,$ as u,c as y}from"./vendor-IbtLpNAR.js";import{_ as p}from"./index-D0qv3Z0B.js";/**
 * @license lucide-vue-next v0.511.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const k=s("circle-check",[["circle",{cx:"12",cy:"12",r:"10",key:"1mglay"}],["path",{d:"m9 12 2 2 4-4",key:"dzmm74"}]]);/**
 * @license lucide-vue-next v0.511.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const d=s("circle-x",[["circle",{cx:"12",cy:"12",r:"10",key:"1mglay"}],["path",{d:"m15 9-6 6",key:"1uzhvr"}],["path",{d:"m9 9 6 6",key:"z0biqf"}]]);/**
 * @license lucide-vue-next v0.511.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const f=s("clock",[["circle",{cx:"12",cy:"12",r:"10",key:"1mglay"}],["polyline",{points:"12 6 12 12 16 14",key:"68esgv"}]]);/**
 * @license lucide-vue-next v0.511.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const g=s("info",[["circle",{cx:"12",cy:"12",r:"10",key:"1mglay"}],["path",{d:"M12 16v-4",key:"1dtifu"}],["path",{d:"M12 8h.01",key:"e9boi3"}]]),b=["title"],h={class:"bw-status-tag__label"},_=o({name:"StatusTag",__name:"index",props:{status:{},label:{},title:{}},setup(t){const e=t,c=y(()=>e.status==="positive"||e.status==="success"?k:e.status==="negative"?d:e.status==="info"?g:f);return(x,C)=>(a(),i("span",{class:n(["bw-status-tag",`bw-status-tag--${t.status}`]),title:t.title||t.label},[(a(),l(r(c.value),{size:13,class:"bw-status-tag__icon"})),m("span",h,u(t.label),1)],10,b))}}),w=p(_,[["__scopeId","data-v-6e3bfb69"]]);export{k as C,w as S};
