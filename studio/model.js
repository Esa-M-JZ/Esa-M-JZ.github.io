/* MJZ — anatomical sections and bind pose, in studio atlas units.
   Each loft has a front, temples and a back. The neck has its own skin weights.
   Head, pinnae and jacket share coordinates but have separate topology. */
(function(root){
'use strict';
const {min,max,abs,sin,cos,sqrt,exp,PI}=Math;
const clamp=(x,a=0,b=1)=>min(b,max(a,x));
const S=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t)};
const bell=(a,b)=>exp(-a*a-b*b);
const skull=[
 [0,565,667,20,-32],[18,541,692,86,-29],[45,490,739,135,-26],[80,409,817,178,-25],
 [128,380,867,222,-22],[166,339,902,249,-20],[220,318,930,270,-18],
 [276,307,935,275,-12],[311,304,928,264,-11],[355,347,895,241,-9],
 [388,364,878,225,0],[405,385,867,221,4],[420,433,841,217,9],
 [438,453,824,213,11],[470,463,816,214,11],[506,476,802,217,16],
 [547,482,796,216,19],[576,488,789,215,22],[596,495,781,209,29],
 [610,503,773,208,45],[630,521,754,210,62],[650,543,733,209,85],
 [670,566,708,206,103],[686,589,686,200,128],[695,608,666,190,147],
 [699,623,654,179,156],[700,639,640,165,163]
];
const trunk=[
 [565,544,720,74,-13],[590,514,752,95,-8],[620,501,771,119,-5],[660,496,775,128,0],
 [680,471,784,134,1],[700,438,825,141,4],[738,408,856,148,6],[772,389,869,152,8],
 [802,332,921,158,8],[845,238,1022,181,3],[895,146,1104,207,0],
 [950,102,1159,226,-4],[1020,66,1193,233,-6],[1120,25,1226,246,-7],[1204,8,1245,248,-10],[1254,7,1246,253,-12]
];
function interp(rows,idx,t,k){
 const a=rows[max(idx-1,0)],b=rows[idx],c=rows[idx+1],d=rows[min(rows.length-1,idx+2)];
 const y=c[0]-b[0],m=(c[k]-a[k])*y/(c[0]-a[0]),n=(d[k]-b[k])*y/(d[0]-b[0]);
 return b[k]+t*(m+t*(3*(c[k]-b[k])-2*m-n+t*(2*(b[k]-c[k])+m+n)));
}
function anatomy(x,y){
 const dx=x-642, q=abs(dx), u=x-636;
 // Brow ridge, eye sockets, globes, cheekbones, bridge, tip and alae.
 return 16*bell((q-83)/61,(y-380-.11*(82-q))/20)
       -21*bell((q-82)/56,(y-420)/35)+12*bell((q-79)/31,(y-422)/24)
       +13*bell((q-113)/45,(y-494)/48)
       +36*bell(dx/26,(y-475)/64)+40*bell(dx/30,(y-510)/23)
       +21*bell((q-29)/14,(y-521)/14)-8*bell(dx/32,(y-537)/7)
       +11*bell(dx/67,(y-576)/36)+9*bell(dx/54,(y-579)/8)
       +12*bell(dx/46,(y-595)/10)-5*bell(dx/35,(y-618)/12)
       +13*bell(dx/60,(y-656)/28)
       +18*bell((u+110)/59,(y-190)/98)+27*bell((u-100)/86,(y-205)/88)
       +28*bell((u-40+.12*(y-275))/27,(y-324)/60)
       +18*bell((u+119)/34,(y-299)/56)+12*bell((u+10)/18,(y-312)/50)
       +17*bell((u-136)/74,(y-321+.19*u)/44);
}
function makeModel(light=false){
 const v=[],tri=[];
 function add(x,y,z,u,vv,joint,tint=1){
   // Align the youthful hair volume to the lower, side-parted fringe.
   const py=y+max(0,290-y)*.132;
   v.push(x,py,z,u,vv,joint,tint,0,0,0);
 }
 function grid(n,m,fn){
  let first=v.length/10;
  for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){
   fn(i/n,j/m);
   if(i<n&&j<m){
    const a=first+(n+1)*j+i,b=a+1,c=a+n+1,d=c+1;
    tri.push(a,b,c,b,d,c);
   }
  }
 }
 function loft(rows,head){
  const n=head?(light?76:158):(light?38:82),m=head?(light?77:157):(light?32:52);
  grid(n,m,(s,t)=>{
   const y=rows[0][0]+t*(rows.at(-1)[0]-rows[0][0]);
   let i=0;while(i+2<rows.length&&rows[i+1][0]<y)i++;
   const r=(y-rows[i][0])/(rows[i+1][0]-rows[i][0]);
   const [l,h,f,a]=[1,2,3,4].map(k=>interp(rows,i,r,k));
   // Back surfaces use a reduced angular sampling budget.
   const theta=s<.14?-PI+(s/.14)*PI/2:s>.86?PI/2+(s-.86)/.14*PI/2:(s-.5)/.72*PI;
   const c=cos(theta),u=sin(theta),R=(h-l)*.5,mid=(l+h)*.5;
   let x=mid+R*u, z,tx=x,ty=y,tint=1;
   const back=c<0;
   if(back){
    z=a+c*(head?min(227,R*1.17):min(190,R*.79));
    tx=mid+Math.sign(u)*R*.987;
    tint=.96-.61*abs(c);
   }else if(head){
    const flat=1-.23*S(290,415,y)*(1-S(607,696,y));
    z=a+(f-a)*Math.pow(c,flat)+anatomy(x,y)*S(700,693,y)*S(0,.35,c);
   }else{
    z=a+(f-a)*Math.pow(c,.79)+18*bell((abs(x-632)-152)/60,(y-823)/92);
   }
   if(!head){
    const q=abs(tx-639);
    const lowest=716-.0045*q*q;
    if(y<lowest)ty=lowest+(lowest-y)*.09;
    if(y<718&&q>128){tx=clamp(tx,501,771);ty=max(y,645);}
    if(y>=670 && y<720 && (x<497||x>775)){tx=x;ty=y}
    if(y<735)tint*=.69+.31*S(620,735,y);
   }
   // Ears attach behind the cheeks. Don't project either ear onto the jaw.
   if(head&&y>407&&y<548&&abs(tx-638)>145){
    const blend=S(407,450,y);
    tx=tx+(clamp(tx,453,826)-tx)*blend;
   }
   if(head&&y>473&&abs(tx-638)>116){
    const fall=S(473,547,y)*(1-S(569,628,y));
    tx-=(tx<638?-1:1)*fall*8*S(.63,.98,abs(u));
   }
   const weight=head?1:.115+.17*(1-S(590,833,y));
   add(x,head?y:y-38*S(580,817,y)*(1-S(890,1254,y)),z,tx,ty,weight,tint);
  });
 }
 loft(trunk,false);
 // Inner ear folds and outer helix. Local axis slopes away from the cheek.
 const ear=[[385,416,468],[410,399,482],[449,395,492],[490,411,498],[530,433,502],[550,451,501],[559,475,488]];
 for(let side of [-1,1]){
  const N=light?16:38;
  grid(N,N,(s,t)=>{
   const y=395+t*154;
   let k=0;while(k+2<ear.length&&ear[k+1][0]<y)k++;
   const p=(y-ear[k][0])/(ear[k+1][0]-ear[k][0]);
   const q=interp(ear,k,p,1)*(1-s)+interp(ear,k,p,2)*s;
   let x=side<0?q:1271-q;
   let z=11+47*s+17*bell((s-.25)/.21,(t-.43)/.46)-14*bell((s-.58)/.22,(t-.48)/.22);
   add(x,y,z,x,y,1);
  });
 }
 loft(skull,true);
 // Area-weighted normals, computed once in the bind pose.
 for(let i=0;i<tri.length;i+=3){
  const a=tri[i]*10,b=tri[i+1]*10,c=tri[i+2]*10;
  let x=v[b]-v[a],y=v[b+1]-v[a+1],z=v[b+2]-v[a+2];
  let X=v[c]-v[a],Y=v[c+1]-v[a+1],Z=v[c+2]-v[a+2];
  for(const idx of [a,b,c]){
   v[idx+7]+=y*Z-z*Y;v[idx+8]+=z*X-x*Z;v[idx+9]+=x*Y-y*X;
  }
 }
 for(let i=7;i<v.length;i+=10){
  const f=Math.hypot(v[i],v[i+1],v[i+2])||1;
  v[i]/=f;v[i+1]/=f;v[i+2]/=f;
 }
 if(v.length/10>=65536)throw Error('Index overflow');
 return {vertices:new Float32Array(v),indices:new Uint16Array(tri)};
}
root.studioMesh=makeModel;
})(typeof window==='undefined'?module.exports:window);
