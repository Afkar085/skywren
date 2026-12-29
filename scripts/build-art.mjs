import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
const blender = process.env.SKYWREN_BLENDER ?? '.tools/blender-4.5.9-windows-x64/blender.exe';
if (!existsSync(blender)) throw Error(`Blender unavailable at ${blender}. See README.md.`);
for (const [exe,args] of [
  [blender,['--background','--python','art/bevel-cube.py']],
  [process.execPath,['node_modules/@gltf-transform/cli/bin/cli.js','meshopt','assets/generated/bevel-cube.raw.glb','assets/generated/bevel-cube.glb']],
  [process.execPath,['node_modules/@gltf-transform/cli/bin/cli.js','validate','assets/generated/bevel-cube.glb']]
]) {
  const result = spawnSync(exe,args,{stdio:'inherit',windowsHide:true});
  if (result.error) throw result.error;
  if (result.status !== 0) process.exit(result.status ?? 1);
}
