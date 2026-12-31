// Offline only. See REGIONAL-STREETS.md for the pinned authoring packages.
const {createRequire}=require('node:module');
const {join,resolve}=require('node:path');
const local=createRequire(resolve('output/regional/author/package.json'));
const {NodeIO}=local('@gltf-transform/core');
const {KHRMeshQuantization}=local('@gltf-transform/extensions');
const {weld,prune,quantize}=local('@gltf-transform/functions');

async function pack(){
  const io=new NodeIO().registerExtensions([KHRMeshQuantization]);
  for(const name of process.argv.slice(2)){
    const doc=await io.read(join('output/regional',name+'.glb'));
    await doc.transform(weld(),quantize({quantizePosition:15,quantizeColor:8}),prune());
    const primitives=doc.getRoot().listMeshes().flatMap(mesh=>mesh.listPrimitives());
    if(primitives.length!==1||!primitives[0].getAttribute('COLOR_0'))throw Error(name);
    await io.write(join('assets/models/regional',name+'.glb'),doc);
  }
}
pack().catch(error=>{console.error(error);process.exitCode=1});
