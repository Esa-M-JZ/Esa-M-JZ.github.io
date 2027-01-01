/* MJZ · sculpted vinyl bust. Cross sections store (height, left, right, front, side). */
(function(root){
'use strict';
const {min,max,abs,sin,cos,sqrt,exp,PI}=Math;
const clamp=(x,a=0,b=1)=>min(b,max(a,x));
const S=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t)};
const bell=(a,b)=>exp(-a*a-b*b);


const skull=[
 [0,460,504,55,-15],[14,418,516,79,-19],[35,396,498,121,-18],[43,390,737,138,-18],
 [49,386,760,149,-17],[80,374,767,179,-16],[98,371,802,211,-14],
 [124,375,858,245,-14],[142,347,887,267,-10],[166,309,909,279,-8],[195,285,975,295,-6],
 [221,273,977,309,-2],[238,282,959,318,0],[278,238,986,330,0],[325,217,1007,337,-1],
 [353,214,1003,342,0],[362,247,977,343,0],[391,234,998,348,5],[413,232,1008,353,8],
 [432,233,979,353,12],[460,243,977,353,15],[467,267,975,349,15],[495,277,968,343,19],
 [507,278,946,339,20],[532,316,918,339,23],[562,351,893,346,26],[581,375,870,356,33],
 [605,377,867,351,41],[640,381,863,338,53],[676,394,854,319,72],[700,409,838,306,92],
 [724,436,801,290,126],[743,481,762,266,150],[758,554,692,236,187],[764,604,648,218,204]
];
const hood=[
 [643,426,805,49,-46],[680,368,868,76,-36],[716,330,888,88,-28],[760,303,921,114,-14],
 [800,289,932,118,-11],[841,311,914,149,-10],[882,273,935,174,-10],[928,242,961,182,-8],
 [984,228,995,195,-5],[1022,200,1021,210,-2],[1080,168,1049,231,-2],[1157,145,1066,240,-3],
 [1187,147,1064,248,-3],[1223,170,1046,253,-5],[1254,176,1018,256,-7]
];
const ears=[[499,303,360,139,64],[512,280,367,167,79],[538,259,380,176,88],[570,247,399,191,95],[606,249,409,196,108],[644,268,414,183,113],[672,299,407,166,115],[687,331,382,157,126],[695,342,366,152,142]];
function interp(rows,idx,t,k){
 const a=rows[max(idx-1,0)],b=rows[idx],c=rows[idx+1],d=rows[min(rows.length-1,idx+2)];
 const y=c[0]-b[0],m=(c[k]-a[k])*y/(c[0]-a[0]),n=(d[k]-b[k])*y/(d[0]-b[0]);
 return b[k]+t*(m+t*(3*(c[k]-b[k])-2*m-n+t*(2*(b[k]-c[k])+m+n)));
}

function sculpture(x,y) {
 const d=x-627,q=abs(d);
 return 22*bell((q-126)/80,(y-464-.21*(125-q))/26)
 -29*bell((q-131)/78,(y-530)/54)+35*bell((q-132)/51,(y-533)/43)
 +27*bell((q-155)/67,(y-612)/53)+24*bell(d/27,(y-565)/45)
 +28*bell(d/25,(y-579)/17)-6*bell(d/19,(y-596)/7)
 +11*bell((d-20)/50,(y-653)/14)+11*bell((d-20)/31,(y-667)/8)
 +9*bell(d/71,(y-734)/34)+19*bell((d+37-.25*(y-330))/21,(y-372)/81)
 +26*bell((d+168+.23*(y-205))/51,(y-263)/152)
 +29*bell((d-137-.55*(y-280))/72,(y-265)/128)
 +30*bell((d-12-.63*(y-130))/97,(y-121)/52)
 +23*bell((q-205)/48,(y-387-.24*d)/80);
}
function makeModel(light=false){
 const v=[],tri=[];
 function add(x,y,z,u,vv,joint,tint=1){v.push(x,y,z,u,vv,joint,tint,0,0,0)}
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

 function loft(rows,part,right=false){
  const head=part==='skull',body=part==='hood',ear=part==='ear';
  const [n,m]=head?(light?[82,75]:[147,133]):body?(light?[47,39]:[86,67]):(light?[28,26]:[44,43]);
  grid(n,m,(s,t)=>{
   const y=rows[0][0]+t*(rows.at(-1)[0]-rows[0][0]);
   let i=0;while(i+2<rows.length&&rows[i+1][0]<y)i++;
   const r=(y-rows[i][0])/(rows[i+1][0]-rows[i][0]);
   let [l,h,f,a]=[1,2,3,4].map(k=>interp(rows,i,r,k));
   if(right){const k=1244;[l,h]=[k-h,k-l]}
   const theta=s<.13?-PI+(s/.13)*PI/2:s>.87?PI/2+(s-.87)/.13*PI/2:(s-.5)/.74*PI;
   const c=cos(theta),u=sin(theta),R=(h-l)*.5,mid=(l+h)*.5;
   let x=mid+R*u,z,tx=x,ty=y,tint=1;
   if(c<0){
    z=a+c*min(head?152:body?82:65,R*.59)*S(0,150,y);
    tx=head&&y<528?x:mid+Math.sign(u)*R*.993;
    tint=.87-.35*abs(c);
   }else if(head){
    const flat=1-.18*S(265,467,y)*(1-S(680,770,y));
    z=a+(f-a)*Math.pow(c,flat)+sculpture(x,y)*S(772,763,y)*S(0,.43,c);
   }else if(body){
    const q=abs(x-619);
    z=a+(f-a)*Math.pow(c,.67)+30*bell((q-166)/96,(y-857)/65)+14*bell((q-342)/52,(y-1075)/133)+69*bell((x-653)/132,(y-1145)/100)+18*bell((x-505-.6*(y-980))/38,(y-980)/125);
   }else{
    z=a+(f-a)*Math.pow(c,.71);
    if(ear)z+=16*bell((abs(u)-.61)/.19,(y-607)/37);
    const earU=right?1244-x:x;
    z+=32*bell((earU-345)/23,(y-593)/27)+26*bell((earU-349-.16*(y-633))/13,(y-651)/35);
   }
   if(head){
    const q=abs(tx-629);
    if(y>502&&y<687){
     const q=S(502,552,y);tx+=(clamp(tx,350+.21*(y-506),895-.24*(y-506))-tx)*q;
    }
   }
   if(body){
    const q=abs(tx-628),seam=771-.00096*q*q;
    if(y<seam){
      ty=seam+7+(seam-y)*.048;
      tint*=.65+.35*S(seam-64,seam,y);
    }
   }

   if(head&&y<183)z=z*(.31+.69*S(10,183,y));

   if(head&&y>490&&y<683&&c>.02&&c<.53)z+=28*S(0,.28,c)*(1-S(.28,.53,c));

   const weight=body?.18+.10*(1-S(689,953,y)):1;
   add(x,y,z,tx,ty,weight,tint);
  });
 }
 loft(hood,'hood');
 for(let right of [false,true]){
  loft(ears,'ear',right);
 }
 loft(skull,'skull');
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
