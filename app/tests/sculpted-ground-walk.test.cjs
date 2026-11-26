const {test}=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=process.env.PKU_APP_ROOT||path.resolve(__dirname,'..');
const sample=require(path.join(root,'tools/sculpted-ground-contact.cjs'));
const scope=vm.createContext({YY:{},atob}),read=p=>fs.readFileSync(path.join(root,p),'utf8');
vm.runInContext(read('src/campus-terrain.js'),scope);
const T=scope.YY.CampusTerrain,identity=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1];
const vertexArray=triangles=>new Float32Array(triangles.flatMap(t=>t.flatMap(p=>[...p,0,1,0,0,0])));
const empty={version:2,tileSize:32,tiles:[],courtIds:[]};

test('the local contact preserves a clipped dry edge, rejects steep faces and never grants a water crossing',()=>{
 // The slope has a short sharp crest between two nodes of the 25 cm grid.
 const xs=[0,.113,.4],ys=[0,.14,0],faces=[];
 for(let i=1;i<xs.length;i++){
  const a=[xs[i-1],ys[i-1],0],b=[xs[i-1],ys[i-1],.46],c=[xs[i],ys[i],.46],d=[xs[i],ys[i],0];
  faces.push([a,b,c],[a,c,d]);
 }
 faces.push([[1,0,0],[1,0,.5],[1.1,1,0]]);
 const m=identity.slice();m[12]=-312;m[13]=.33;m[14]=-331;
 const grid=sample(vertexArray(faces),m);assert(grid.fine[0]>0);
 T.registerDecks({...empty,sculpted:[grid]});
 for(const x of [.04,.09,.113,.15,.19,.24,.32]){
  const visible=x<=.113?.14*x/.113:.14*(.4-x)/(.4-.113);
  assert(Math.abs(T.sculptedFloor(-312+x,-330.8)-(.33+visible))<.022,'crest at '+x);
 }
 assert.equal(T.sculptedFloor(-311.59,-330.8),null);
 assert.equal(T.sculptedFloor(-310.95,-330.9),null);
 assert.equal(T.walkFloor(-311.8,-330.8,true),null);
 T.registerDecks(empty);assert.equal(T.sculptedFloor(-311.8,-330.8),null);
});

const prepared=path.join(root,'assets/runtime-v46/scene/relief-walkways.json');
test('prepared contacts meet the published Xiaojing west shoulder and the eastern island bend',{skip:!fs.existsSync(prepared)},()=>{
 T.registerDecks(JSON.parse(fs.readFileSync(prepared)));
 const controls=[[-312.18,-331.06,.835909],[-22.7848,-179.1954,.536883]];
 for(const [x,z,expected] of controls){
  const soil=T.sculptedFloor(x,z);
  assert(Number.isFinite(soil)&&Math.abs(soil-expected)<.011,'published dry surface at '+[x,z]+' gave '+soil);
  assert.equal(T.walkFloor(x,z,true),null);
 }
 assert.equal(T.sculptedFloor(-318,-338),null,'Fangchi basin');
 assert.equal(T.sculptedFloor(-80.775,-194.4),null,'water under the island bridge');
 assert(T.walkFloor(-80.775,-194.4,true)!=null,'the deck still supplies the crossing');
});

test('Stone Boat path rejects the uphill rock face and follows the open soil shoulder',{skip:!fs.existsSync(prepared)},()=>{
 T.registerDecks(JSON.parse(fs.readFileSync(prepared)));
 const bodyHits=(x,z)=>T.wallHits(x,z,-.293+.23,-.293+1.68,.22);
 assert(bodyHits(-21.229,-161.214),'first steep ledge above path 175');
 assert(bodyHits(-21.799,-159.694),'second steep face at the same walking height');
 assert.equal(bodyHits(-19.45,-161.214),false,'path centre next to the ledge');
 assert.equal(bodyHits(-14.5,-166.313),false,'landing to the deck');
 const soil=T.walkFloor(-22.939,-178.694);
 assert(Number.isFinite(soil)&&Math.abs(soil-.86989)<.001,'visible verge triangle');
 assert.equal(T.walkFloor(-22.939,-178.694,true),null,'soil stays ordinary dry land');
 assert(Number.isFinite(T.walkFloor(-14.5,-166.313,true)),'landing still supports crossing');
});
