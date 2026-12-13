// Procedural maze generation: recursive-backtracker carving plus a few
// knocked-through loops, so a wrong turn is costly but never a dead trap.
export function mulberry(seed){let a=seed>>>0;return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
export function generateMaze(cols,rows,rng){
  const grid=Array.from({length:rows},()=>Array(cols).fill(1)); // 1 wall, 0 floor
  const stack=[[1,1]];grid[1][1]=0;
  const dirs=[[2,0],[-2,0],[0,2],[0,-2]];
  while(stack.length){
    const [x,y]=stack[stack.length-1];
    const opts=dirs.filter(([dx,dy])=>{const nx=x+dx,ny=y+dy;return nx>0&&ny>0&&nx<cols-1&&ny<rows-1&&grid[ny][nx]===1});
    if(!opts.length){stack.pop();continue}
    const [dx,dy]=opts[Math.floor(rng()*opts.length)];
    grid[y+dy/2][x+dx/2]=0;grid[y+dy][x+dx]=0;stack.push([x+dx,y+dy]);
  }
  // Knock through ~7% of interior walls to create loops and escape routes.
  for(let y=1;y<rows-1;y++)for(let x=1;x<cols-1;x++)
    if(grid[y][x]===1&&rng()<0.07&&((grid[y][x-1]===0&&grid[y][x+1]===0)||(grid[y-1][x]===0&&grid[y+1][x]===0)))grid[y][x]=0;
  return grid;
}
export function shortestPath(grid,sx,sy,tx,ty){
  const rows=grid.length,cols=grid[0].length,prev=new Map(),q=[[sx,sy]];
  prev.set(sx+','+sy,null);
  while(q.length){const [x,y]=q.shift();if(x===tx&&y===ty)break;
    for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){const nx=x+dx,ny=y+dy,k=nx+','+ny;
      if(nx>=0&&ny>=0&&nx<cols&&ny<rows&&grid[ny][nx]===0&&!prev.has(k)){prev.set(k,[x,y]);q.push([nx,ny])}}}
  if(!prev.has(tx+','+ty))return[];
  const path=[];let cur=[tx,ty];
  while(cur){path.unshift(cur);cur=prev.get(cur[0]+','+cur[1])}
  return path;
}
export function farFloorTiles(grid,sx,sy,rng,count,minDist){
  const dist=new Map([[sx+','+sy,0]]),q=[[sx,sy]];
  while(q.length){const [x,y]=q.shift();const d=dist.get(x+','+y);
    for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){const nx=x+dx,ny=y+dy,k=nx+','+ny;
      if(grid[ny]&&grid[ny][nx]===0&&!dist.has(k)){dist.set(k,d+1);q.push([nx,ny])}}}
  const tiles=[...dist.entries()].filter(([,d])=>d>=minDist).map(([k,d])=>{const [x,y]=k.split(',').map(Number);return{x,y,d}});
  tiles.sort((a,b)=>b.d-a.d);
  const picked=[];
  for(const t of tiles){if(picked.length>=count)break;
    if(picked.every(p=>Math.abs(p.x-t.x)+Math.abs(p.y-t.y)>5))picked.push(t)}
  while(picked.length<count&&tiles.length)picked.push(tiles[Math.floor(rng()*tiles.length)]);
  return picked;
}
