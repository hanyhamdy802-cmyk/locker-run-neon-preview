/* LOCKER RUN - road shape modules. Procedural centerline generator.
   A shape = piecewise (curvature k, grade g, width-scale w) over arc length s.
   Integrate once -> centerline samples -> ribbon geometry. No hand modelling. */
/* vendored from the road-shape module produced by the road-design agent (main 6:58). Logic unchanged;
   only the module wrapper is ESM so the game can import it. */

var G=9.81, LANE=3.6, BASE_W=12.0;
function smooth(t){ return t*t*(3-2*t); }

function profile(segs, blend){
  blend = (blend===undefined)?12:blend;
  var acc=0, M=[], i;
  for(i=0;i<segs.length;i++){ var s=segs[i]; M.push({start:acc,end:acc+s.L,L:s.L,k:s.k||0,g:s.g||0,w:(s.w===undefined?1:s.w)}); acc+=s.L; }
  var total=acc;
  return { total:total, segs:M, at:function(s){
    s=Math.max(0,Math.min(total,s));
    var i=0; while(i<M.length-1 && s>M[i].end) i++;
    var m=M[i], p=M[i-1];
    if(!p) return {k:m.k,g:m.g,w:m.w,seg:i};
    var b=Math.min(0.5, blend/(2*m.L)), u=(s-m.start)/m.L, t=0;
    if(u<b) t=1-smooth(u/b);
    return {k:m.k+(p.k-m.k)*t, g:m.g+(p.g-m.g)*t, w:m.w+(p.w-m.w)*t, seg:i};
  }};
}

function path(prof, ds){
  ds=ds||1; var pts=[], x=0,y=0,z=0,th=0, s;
  for(s=0;s<=prof.total+1e-6;s+=ds){
    var p=prof.at(s);
    pts.push({s:s,x:x,y:y,z:z,th:th,k:p.k,g:p.g,w:p.w});
    th+=p.k*ds; x+=Math.sin(th)*ds; z+=Math.cos(th)*ds; y+=p.g*ds;
  }
  return pts;
}

/* bank so that gravity matches the turn at the shape's design speed */
function bankAt(k, v, maxDeg){
  var b = Math.atan(v*v*Math.abs(k)/G);
  var mx = (maxDeg||28)*Math.PI/180;
  if(b>mx) b=mx;
  return -Math.sign(k)*b;          /* k>0 turns right -> raise the left edge */
}

var SHAPES=[
{ id:'sweeper', name:'Banked sweeper', startS:25, designV:24, bank:true,
  desc:'One long constant-radius arc, banked to the design speed, so the road tilts like a velodrome instead of sliding sideways.',
  segs:[{L:25},{L:124,k:1/95,g:-0.015},{L:35}] },

{ id:'slalom', name:'S-curve slalom', startS:18, designV:22, bank:true,
  desc:'Two equal opposite arcs back to back with a short breather between them: one rhythm, two lane commitments.',
  segs:[{L:18},{L:68,k:1/65},{L:14},{L:68,k:-1/65},{L:22}] },

{ id:'chicane', name:'Chicane', startS:20, designV:18, bank:true,
  desc:'Tight alternating kinks with almost no straight between them: the road snaps left-right and punishes a late read.',
  segs:[{L:20},{L:32,k:1/38},{L:12},{L:32,k:-1/38},{L:26}] },

{ id:'crest', name:'Crest (rise and blind drop)', startS:20, designV:26,
  desc:'A long climb to a rounded top: the road ahead disappears over the brow, so the level must keep that brow empty.',
  segs:[{L:20},{L:45,g:0.085},{L:25,g:0.085},{L:25,g:-0.085},{L:45,g:-0.085},{L:20}] },

{ id:'dip', name:'Dip / bowl', startS:20, designV:26,
  desc:'A sharp descent into a bowl and back out: the camera drops with the rider and the far wall of the bowl fills the screen.',
  segs:[{L:20},{L:35,g:-0.11},{L:30,g:-0.11},{L:35,g:0.11},{L:30,g:0.11},{L:20}] },

{ id:'kicker', name:'Kicker with gap', startS:20, designV:20, gap:[34,43],
  desc:'A short 18-degree kicker, a hole in the road, and a landing ramp: the only shape that turns speed into airtime.',
  segs:[{L:20},{L:14,g:0.33},{L:9,g:0.33},{L:30,g:-0.10},{L:20}] },

{ id:'elevated', name:'Elevated viaduct', startS:30, designV:26, walls:[30,300], pillars:true, groundLow:true,
  desc:'The road climbs onto a walled viaduct with nothing either side: the lane width becomes the only safe space.',
  segs:[{L:30,g:0.08},{L:120,g:0.08},{L:150,g:0},{L:30,g:-0.08}] },

{ id:'tunnel', name:'Tunnel', startS:40, designV:28, roof:[40,150],
  desc:'A roofed section that drops the light and frames the exit as a bright hole: pure contrast, and a free speed sensation.',
  segs:[{L:40},{L:110},{L:40}] },

{ id:'split', name:'Fork / split', startS:60, designV:22, island:[110,210],
  desc:'The road widens and a raised island cuts it into two routes that run side by side before rejoining.',
  segs:[{L:60},{L:40,w:2.0},{L:120,w:2.0},{L:40}] },

{ id:'pinch', name:'Pinch', startS:40, designV:24,
  desc:'A hard narrowing to just under two lanes: everything the player has to dodge is funnelled into one corridor.',
  segs:[{L:40},{L:40,w:0.58},{L:70,w:0.58},{L:40}] },

{ id:'plaza', name:'Open plaza', startS:30, designV:26,
  desc:'A wide open square: no walls, no curve, maximum freedom to reposition, and the visual breather between two hard shapes.',
  segs:[{L:30},{L:40,w:2.2},{L:110,w:2.2},{L:40}] },

{ id:'descent', name:'Long descent', startS:25, designV:30,
  desc:'A sustained 13 percent drop: the one shape that gives speed away for free and makes the next shape arrive early.',
  segs:[{L:25},{L:180,g:-0.13},{L:60,g:-0.13},{L:35}] }
];


export { G, LANE, BASE_W, SHAPES, profile, path, bankAt };
