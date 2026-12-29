// Joins pictures into one sheet. usage: node scripts/sheet.mjs out.jpg columns width a.jpg b.jpg ...
import sharp from 'sharp'
const [out,cols,w,...files]=process.argv.slice(2),W=+w,H=Math.round(W*9/16)
const tiles=await Promise.all(files.map(f=>sharp(f).resize(W,H,{fit:'cover'}).toBuffer()))
await sharp({create:{width:W*cols,height:H*Math.ceil(files.length/cols),channels:3,background:'#000'}}).composite(tiles.map((input,i)=>({input,left:i%cols*W,top:Math.floor(i/cols)*H}))).jpeg({quality:88}).toFile(out)
