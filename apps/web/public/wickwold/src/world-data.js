// Authored Wickwold: regions, the land profile, and every landmark, NPC, shrine, ladder,
// platform, collectible, signpost and waystone placed along the Pilgrim's Road.
export const REGIONS=[
  {id:'hearthglen',name:'Làng Bếp Lửa',sub:'Nơi ngọn đèn cuối còn cháy',x0:0,x1:2350,tint:'#ffb066'},
  {id:'fields',name:'Đồng Đèn Lồng',sub:'Con đường của người thắp đèn',x0:2350,x1:3900,tint:'#ffd27a'},
  {id:'whisperwood',name:'Rừng Thì Thầm',sub:'Nơi Cây Cổ Thụ nằm mơ',x0:3900,x1:6350,tint:'#8fe8b8'},
  {id:'gorge',name:'Hẻm Dây Chuông',sub:'Cây cầu treo chuông nhỏ',x0:6350,x1:7250,tint:'#c9a6ff'},
  {id:'mere',name:'Hồ Gương',sub:'Tấm gương của bầu trời',x0:7250,x1:10550,tint:'#8fd4ff'},
  {id:'skybridge',name:'Vách Cầu Mây',sub:'Bậc thang của người gác sao',x0:10550,x1:13300,tint:'#c9b1ff'},
  {id:'starfall',name:'Đồi Sao Rơi',sub:'Đỉnh cao nhất Xứ Đèn',x0:13300,x1:15400,tint:'#ffe08a'}];
// height profile rows: [x0,x1,y0,y1,hillAmp,hillFreq,phase] (amp 0 = straight ramp)
export const SEG=[[0,240,566,562,5,0.0043,0.5],[240,288,562,562,0,0,0],[288,290,562,592,0,0,0],[290,490,592,592,0,0,0],[490,492,592,562,0,0,0],[492,540,562,562,0,0,0],[540,1000,562,562,4,0.0032,0.2],[1000,1230,562,542,6,0.0065,1.1],[1230,1400,542,486,0,0,0],[1400,1510,486,486,0,0,0],[1510,1720,486,548,0,0,0],[1720,1960,548,548,4,0.005,0.4],[1960,2060,548,528,0,0,0],[2060,2160,528,528,0,0,0],[2160,2350,528,560,8,0.0072,0.6],[2350,2900,560,560,18,0.004,0.5],[2900,3400,560,562,26,0.0032,1.7],[3400,3900,562,556,20,0.0047,0.3],[3900,4200,556,574,8,0.0072,0.2],[4200,4700,574,574,10,0.0065,0.8],[4700,5000,574,550,6,0.0072,0.1],[5000,5250,550,550,0,0,0],[5250,5600,550,566,8,0.0072,0.5],[5600,5820,566,562,6,0.0072,0.3],[5820,6020,562,562,0,0,0],[6020,6350,562,558,9,0.0058,0.7],[6350,6372,558,990,0,0,0],[6372,7228,990,990,0,0,0],[7228,7250,990,556,0,0,0],[7250,7340,556,592,0,0,0],[7340,7392,592,592,0,0,0],[7392,7412,592,770,0,0,0],[7412,8930,770,770,0,0,0],[8930,8972,770,612,0,0,0],[8972,9002,612,600,0,0,0],[9002,9050,600,566,0,0,0],[9050,9190,566,566,3,0.0108,0.3],[9190,9250,566,600,0,0,0],[9250,9285,600,612,0,0,0],[9285,9330,612,770,0,0,0],[9330,10040,770,770,0,0,0],[10040,10076,770,612,0,0,0],[10076,10110,612,600,0,0,0],[10110,10165,600,592,0,0,0],[10165,10260,592,524,0,0,0],[10260,10420,524,524,0,0,0],[10420,10550,524,552,0,0,0],[10550,10820,552,540,5,0.0072,0.4],[10820,11020,540,500,0,0,0],[11020,11030,500,420,0,0,0],[11030,11480,420,420,0,0,0],[11480,11490,420,330,0,0,0],[11490,11880,330,330,0,0,0],[11880,11896,330,520,0,0,0],[11896,12070,520,520,0,0,0],[12070,12082,520,320,0,0,0],[12082,12540,320,320,0,0,0],[12540,12566,320,300,0,0,0],[12566,13180,300,300,3,0.009,0.2],[13180,13300,300,520,0,0,0],[13300,13500,520,512,4,0.0072,0.1],[13500,13680,512,452,0,0,0],[13680,13940,452,452,3,0.0108,0.6],[13940,14120,452,384,0,0,0],[14120,14480,384,384,0,0,0],[14480,14620,384,364,0,0,0],[14620,15400,364,364,4,0.005,0.4]];
export const BEACONS=[
  {key:'ember',name:'Tháp Lửa',short:'Lửa',x:1455,region:'hearthglen',style:'flame'},
  {key:'root',name:'Tháp Rễ',short:'Rễ',x:5920,region:'whisperwood',style:'leaf'},
  {key:'tide',name:'Tháp Triều',short:'Triều',x:10340,region:'mere',style:'wave'},
  {key:'gale',name:'Tháp Gió',short:'Gió',x:12880,region:'skybridge',style:'star'},
  {key:'crown',name:'Tháp Bình Minh',short:'Bình Minh',x:14300,region:'starfall',style:'crown'}];
export const SHRINES=[
  {key:'hearth',name:'Lửa trạm Đường Làng',x:1860},{key:'wood',name:'Lửa trạm Cửa Rừng',x:3990},
  {key:'mere',name:'Lửa trạm Bến Hồ',x:7262},{key:'cliff',name:'Lửa trạm Chân Vách',x:10620},{key:'crown',name:'Lửa trạm Đồi Sao',x:13375}];
export const NPCS=[
  {key:'maren',name:'Maren',role:'Người giữ làng',x:866,look:'maren'},
  {key:'fennel',name:'Fennel',role:'Cú rêu của Cây Cổ Thụ',x:4280,look:'fennel',perch:88},
  {key:'pike',name:'Pike',role:'Diệc già lái đò',x:7320,look:'pike'},
  {key:'wren',name:'Wren',role:'Người gác sao',x:10690,look:'wren'}];
export const LADDERS=[
  {id:'hornbeam',x:5040,yTop:420,exitX:5072},{id:'cliff1',x:11006,yTop:420,exitX:11066},
  {id:'cliff2',x:11466,yTop:330,exitX:11530},{id:'cliff3',x:12054,yTop:320,exitX:12134}];
export const PLATFORMS=[
  {id:'footbridge',x0:266,x1:514,y:561,kind:'plank'},
  {id:'b1',x0:4880,x1:5280,y:420,kind:'bough'},{id:'b2',x0:5330,x1:5600,y:372,kind:'bough'},
  {id:'b3',x0:5520,x1:5770,y:306,kind:'bough'},{id:'b4',x0:4540,x1:4820,y:364,kind:'bough'},
  {id:'bridge',x0:6330,x1:7270,y:557,kind:'rope',sag:26},
  {id:'dockW',x0:7384,x1:7472,y:603,kind:'dock'},{id:'dockI1',x0:8914,x1:8992,y:603,kind:'dock'},
  {id:'dockI2',x0:9258,x1:9336,y:603,kind:'dock'},{id:'dockE',x0:10002,x1:10096,y:603,kind:'dock'}];
export const BRIDGE={x0:6330,x1:7270,yEnd:557,sag:26};
export const LAKE={x0:7412,x1:10040};
export const BELL={x:9120};
export const ORRERY={x:12245};
export const OBSERVATORY={x:12335};
export const COTTAGES=[{x:590,w:172,h:128,wall:'#d9c6a8',roof:'#a84a3f',door:0.35},{x:768,w:146,h:112,wall:'#c9b79c',roof:'#7d4a6e',door:0.62},{x:962,w:178,h:136,wall:'#e0cdae',roof:'#b8613f',door:0.3}];
export const WELL_X=682;
// The first thing to light, within reach of where a new journey starts.
export const FIRST_LAMP={x:785};
export const WINDMILL={x:2082};
export const HORNBEAM={x:5112,base:550};
export const SIGNPOSTS=[
  {x:1092,title:'Biển chỉ đường',lines:['Sân làng Bếp Lửa. Tháp Lửa ở trên ngọn đồi phía đông.','Qua cầu gỗ về phía tây là hàng rào vườn cây cũ.']},
  {x:6278,title:'Biển chỉ đường',lines:['Phía trước là Cầu Dây Chuông. Xin bước nhẹ, đừng làm chuông thức giấc.','Bên kia hẻm núi là Hồ Gương, nơi bầu trời nằm xuống mặt nước.']},
  {x:13220,title:'Biển chỉ đường',lines:['Đồi Sao Rơi, bậc thang cuối của con đường thắp đèn.','Hãy thắp đủ bốn tháp đèn trước khi đánh thức Tháp Bình Minh.']}];
export const WAYSTONES=[
  {key:'mile',x:2660,title:'Dặm đường thắp đèn',lines:['Mỗi chiều tà, người thắp đèn đi từ làng Bếp Lửa lên đỉnh Sao Rơi, mang hòn than hồng trong chiếc sừng.','Khi mặt trời lặn dưới rìa thế giới, chỉ còn các tháp đèn ngăn bóng tối tràn vào.']},
  {key:'vow',x:4110,title:'Lời hứa của Cây Cổ Thụ',lines:['Cây Cổ Thụ hứa với người thắp đèn đầu tiên: mỗi năm tỏa bóng sẽ hát ba bài.','Chuông của cây vẫn treo trên cành. Rung chuông lên, cây già sẽ nhớ lại cách hát.']},
  {key:'mirror',x:10572,title:'Tấm gương dưới nước',lines:['Hồ Gương giữ lại bóng của mọi ngôi sao từng rơi xuống.','Người lái đò kể rằng đèn thả trên hồ không bao giờ mất, chỉ đợi có người chèo tới.']},
  {key:'promise',x:14020,title:'Lời hứa của người gác sao',lines:['Từ đài quan sát, người gác cuối cùng đếm từng ngôi sao rơi rồi đặt lại lên trời.','Khi hoàng hôn dài kết thúc, Tháp Bình Minh sẽ mang buổi sáng về khắp Xứ Đèn.']}];
export const COLLECTIBLES={
  tinder:[{x:180},{x:1210},{x:2215}],
  chime:[{x:5020,y:310},{x:5620,y:214},{x:4650,y:268}],
  buoy:[{x:7880},{x:8320},{x:8690}],
  shard:[{x:11330,y:332},{x:12170,y:228},{x:11985,y:210}],
  motes:[[420,520],[1120,500],[1660,448],[2040,480],[2560,486],[3080,494],[3620,480],[4450,508],[5200,356],[5850,520],[6790,470],[8100,584],[9380,560],[10460,470],[11250,330],[11650,268],[12700,250],[13780,400]]};
export const ENDING_VIEW_X=13460;
export const COVER_CAM_X=9910;
