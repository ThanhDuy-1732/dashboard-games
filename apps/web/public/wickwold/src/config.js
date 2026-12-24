// Tuning, palettes, labels and layout constants for Wickwold.
export const VIEW={w:1280,h:800};
export const STEP=1/60;
export const SAVE_KEY='wickwold.save.v1',RUN_KEY='wickwold.run.v1';
export const WORLD={width:15400,minX:70,maxX:15040,waterY:610,fallY:950,horizon:604,mPerPx:0.125};
export const PHYS={walk:235,run:330,accel:2600,brake:3000,airAccel:1500,gravity:1900,jump:620,jumpCut:250,glideFall:56,glideSpeed:250,glideAccel:900,coyote:0.1,buffer:0.13,maxUp:24,bodyH:78,bodyW:30,radius:15};
export const SKIFF={accel:380,drag:1.4,max:255,minX:7428,maxX:10034,docks:[{x0:7384,x1:7560,landX:7432},{x0:8868,x1:9460,landX:0},{x0:9900,x1:10078,landX:10058}]};
export const BEACON_STYLE={ember:{main:'#ff8a3c',glow:'#ffd27a',rune:'#ffb347'},root:{main:'#58d68d',glow:'#c8ffd9',rune:'#7ef0b0'},tide:{main:'#4fb7ff',glow:'#c8ecff',rune:'#7fd4ff'},gale:{main:'#b28dff',glow:'#efe0ff',rune:'#c9b1ff'},crown:{main:'#ffd45e',glow:'#fff6cf',rune:'#ffe08a'}};
export const STAGE_NAMES=['Hoàng hôn dài','Lửa đã nhen','Rừng cất tiếng','Triều dâng','Gió thức giấc','Bình minh trở lại'];
// six-stop sky gradients from deep dusk (0) to dawn (5)
export const SKY_STOPS=[['#070b24','#131a4a','#2e2a72','#6d3d86','#c9617a','#f7a35e'],['#080e2a','#172254','#382f7e','#7b448f','#d66e82','#fcb36c'],['#0a1232','#1d2c62','#44368e','#8a4d9a','#e27b88','#ffc078'],['#0d1738','#243670','#523e9c','#9c5aa6','#ef8b88','#ffd08a'],['#132048','#2f4a8a','#6a58b2','#b774ae','#f6a98e','#ffe0a6'],['#1e4f96','#4a7fc2','#9cc0e2','#f6cfa4','#ffe1a8','#fff4d2']];
export const FONT={serif:'Georgia,"Times New Roman",serif',sans:'system-ui,-apple-system,"Segoe UI",sans-serif'};
export const PALETTE={panel:'rgba(9,12,30,0.72)',panelEdge:'rgba(255,214,150,0.38)',gold:'#ffd27a'};
export const HUD={minimap:{x:1182,y:100,r:56},mute:{x:1236,y:24,r:13},pause:{x:1202,y:24,r:13}};
