/* Same skinning and z-buffer on machines where the browser disables WebGL.
   Rasterize a coarser rig into ImageData. The texture is never tilted as a flat layer. */
(function(root){
'use strict';
const {sin,cos,max,min,abs,ceil,floor}=Math;
function software(mesh,pixels,n){
 const {vertices:v,indices:idx}=mesh,N=v.length/10;
 const rgba=new Uint8ClampedArray(n*n*4), bytes=new Uint32Array(rgba.buffer);
 const zbuf=new Float32Array(n*n),out=new Float32Array(N*4),scale=n/1254;
 function render(yaw,pitch,roll,lift,lookX,lookY,blink=0){
  zbuf.fill(-9999);bytes.fill(0);
  let last=-1,cy,sy,cx,sx,cz,sz;
  for(let i=0,j=0;i<v.length;i+=10,j+=4){
   const w=v[i+5];
   if(w!==last){
    cy=cos(yaw*w);sy=sin(yaw*w);cx=cos(pitch*w);sx=sin(pitch*w);cz=cos(roll*w);sz=sin(roll*w);last=w;
   }
   const x=v[i]-636,y=v[i+1]-523,z=v[i+2]-25;
   const u=cy*x+sy*z,b=cy*z-sy*x,h=y*cx+b*sx;
   out[j]=(636+u*cz-h*sz)*scale;
   out[j+1]=(523+u*sz+h*cz+lift*(w>.8?1:.72))*scale;
   out[j+2]=b*cx-y*sx;
   out[j+3]=v[i+6]*(1+.25*sy*v[i+7]+.27*sx*v[i+8]);
  }
  for(let j=0;j<idx.length;j+=3){
   const a=idx[j]*4,b=idx[j+1]*4,c=idx[j+2]*4;
   const x0=out[a],y0=out[a+1],x1=out[b],y1=out[b+1],x2=out[c],y2=out[c+1];
   const xB=x1-x0,xC=x2-x0,yB=y1-y0,yC=y2-y0;
   const det=xB*yC-xC*yB;
   if(abs(det)<.000001)continue;
   const L=max(0,ceil(min(x0,x1,x2)-.5)),R=min(n-1,floor(max(x0,x1,x2)-.5)),T=max(0,ceil(min(y0,y1,y2)-.5)),B=min(n-1,floor(max(y0,y1,y2)-.5));
   const A=a*2.5,D=b*2.5,E=c*2.5;
   const db=yC/det,dc=-yB/det;
   for(let y=T;y<=B;y++){
    let s=db*(L+.5-x0)-(y+.5-y0)*xC/det, t=dc*(L+.5-x0)+(y+.5-y0)*xB/det;
    for(let x=L;x<=R;x++,s+=db,t+=dc){
     const r=1-s-t;
     if(r<-.00001||s<-.00001||t<-.00001)continue;
     const p=x+y*n,depth=r*out[a+2]+s*out[b+2]+t*out[c+2];
     if(zbuf[p]>=depth)continue;
     let u=v[A+3]*r+v[D+3]*s+v[E+3]*t,h=v[A+4]*r+v[D+4]*s+v[E+4]*t;
     let f=r*out[a+3]+s*out[b+3]+t*out[c+3];
     if(h>399&&h<444&&u>492&&u<782){
      const q=u<641?(u-498)/102:(781-u)/97;
      if(q>0&&q<1){
       const arc=4*q*(1-q),axis=415+24*q;
       const top=axis-(21+7*q)*arc,bottom=axis+(15-10*q)*arc,fold=top+(bottom-top)*blink;
       if(h>top-4&&h<bottom+2){
        if(blink>.015&&h<fold-1){h=bottom+8+(fold-h)*.1;f*=.95-.19*(fold-h)/38;}
        else if(blink>.015&&h<fold+2){h=top-2;f*=.28;}
        else if(h>top+1){
         const k=max(0,min(1,Math.min((h-top-1)*.23,(bottom-h)*.28)))*arc;
         u-=lookX*k;h-=lookY*k;
        }
       }
      }
     }
     const q=(min(1253,max(0,u|0))+min(1253,max(0,h|0))*1254)*4;
     if(pixels[q+3]<20)continue;
     zbuf[p]=depth;
     const k=p*4;
     rgba[k]=pixels[q]*f;rgba[k+1]=pixels[q+1]*f;rgba[k+2]=pixels[q+2]*f;rgba[k+3]=pixels[q+3];
    }
   }
  }
  return rgba;
 }
 return render;
}
root.studioCPU=software;
})(typeof window==='undefined'?module.exports:window);
