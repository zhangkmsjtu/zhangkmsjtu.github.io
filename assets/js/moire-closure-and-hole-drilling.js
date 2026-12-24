(() => {
'use strict';
const root = document.getElementById('moire-plot');
if (!root) return;
root.hidden = false;
const el=id=>root.querySelector('#'+id), plot=el('plot'), a=el('angle'), r=el('outer'), t=Math.asin(.000532*1200), sign=n=>n>0?'+':n<0?'−':'';
const txt=(x,y,v,c='#486270',anchor='middle')=>'<text x="'+x+'" y="'+y+'" text-anchor="'+anchor+'" fill="'+c+'">'+v+'</text>';
const line=(x,y,X,Y,c,d='')=>'<path d="M'+x+' '+y+'L'+X+' '+Y+'" stroke="'+c+'" stroke-width="1.1" stroke-dasharray="'+d+'"/>';
// Lengths are in mm, the modulus in MPa and the angle control in microradians.
function draw(){
let rad=+r.value, delta=+a.value, b=Math.sin(t+delta*1e-6)/Math.sin(t)-1;
// The specimen has a hole radius of 1 mm and the fit begins at 1.2 mm.
const err=z=>70000/1.33*b*(z*z-1.44)/(2*Math.log(z/1.2));
let e=err(rad), L=Math.log(rad/1.2), A=1/Math.sqrt(1-Math.tanh(L)/L);
el('angleVal').textContent=sign(delta)+Math.abs(delta)+' μrad';
el('outerVal').textContent=rad.toFixed(1)+' mm';
el('est').textContent=(50+e).toFixed(2)+' MPa';
el('bias').textContent=sign(e)+Math.abs(e).toFixed(2)+' MPa';
el('ratio').textContent=A.toFixed(2)+' 倍';
const w=Math.max(225,Math.round(plot.getBoundingClientRect().width)),small=w<520,h=small?222:269,left=small?30:44,right=w-(small?15:23),top=35,btm=h-48;
const x=z=>left+(right-left)*(z-1.5)/3.3,y=v=>top+(btm-top)*(58-v)/16;
plot.setAttribute('viewBox','0 0 '+w+' '+h);
let s='<g font-family="Arial,Microsoft YaHei,sans-serif" font-size="'+(small?12:14)+'">'+txt(left,19,'应力 / MPa','#4d6471','start');
for(const v of [42,46,50,54,58]){
s+=line(left,y(v),right,y(v),v===50?'#6a858a':'#d3e4e1',v===50?'5 4':'')+txt(left-8,y(v)+4,v,'#4d6471','end')}
for(const z of (small?[1.5,2.4,3,3.9,4.8]:[1.5,1.8,2.4,3,3.6,4.2,4.8])){
s+=txt(x(z),btm+19,z.toFixed(1))}
s+=txt((left+right)/2,h-4,'取样外半径 R₂ / mm')+txt(right,y(50)+(e>=0?17:-8),'真值 50','#637b81','end');
const xy=Array.from({length:151},(_,i)=>{let z=1.5+3.3*i/150;return x(z).toFixed(2)+','+y(50+err(z)).toFixed(2)});
s+='<polyline fill="none" stroke="#006c66" stroke-width="2.7" points="'+xy.join(' ')+'"/>';
const X=x(rad),Y=y(50+e);
s+=line(X,Y,X,btm,'#b96340','3 3')+'<circle cx="'+X+'" cy="'+Y+'" r="5.5" fill="#ac451e" stroke="#fff" stroke-width="2"/>';
s+=txt(Math.max(left+25,Math.min(right-22,X)),Y+(e>=0?-11:18),(50+e).toFixed(2),'#923914')+'</g>';
plot.innerHTML=s;
}
a.oninput=r.oninput=draw;el('reset').onclick=()=>{a.value=10;r.value=3;draw()};window.addEventListener('resize',draw);
draw();
})();
