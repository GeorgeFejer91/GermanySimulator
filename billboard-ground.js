// City cameras and actor roots share world coordinates. Consume this scratch
// quaternion immediately with copy/multiply. Never rotate the simulation root.
let facing,angles;
export function citySpriteFacing(camera,foot,fullTilt=false,conversing=false){
  facing??=camera.quaternion.clone();
  angles??=camera.rotation.clone();
  const dx=camera.position.x-foot.x,dy=camera.position.y-foot.y,dz=camera.position.z-foot.z;
  const flatSq=dx*dx+dz*dz;
  // Turn toward the eye, even at the edge of a wide view. For a vertical
  // sightline use camera-right, since the ground bearing is undefined.
  const q=camera.quaternion;
  let yaw=flatSq>1e-10?Math.atan2(dx,dz):Math.atan2(2*(q.w*q.y-q.x*q.z),1-2*(q.y*q.y+q.z*q.z));
  // Keep the normal upright pose until foreshortening would exceed 45 degrees.
  // Existing fully pitched paint follows the whole sightline from its sole.
  let pitch=0;
  if(fullTilt||dy*dy>flatSq){
    pitch=Math.atan2(dy,Math.sqrt(flatSq));
    if(!fullTilt)pitch-=Math.sign(dy)*Math.PI/4;
  }
  // A front painting can turn toward the listener once the camera comes
  // around their shoulder. Keep it legible through the swing, including a
  // reverse approach. Preserve the 45-degree sightline limit at the sole.
  let roll=0;
  const listener=conversing?camera.userData?.listenerYaw:null;
  if(Number.isFinite(listener)){
    const turn=Math.atan2(Math.sin(listener-yaw),Math.cos(listener-yaw));
    const elevation=Math.atan2(dy,Math.sqrt(flatSq));
    const limit=fullTilt ? .66 : Math.acos(Math.min(1,Math.SQRT1_2/Math.cos(elevation)));
    const blend=Math.max(0,Math.min(1,(1.52-Math.abs(turn))/.82));
    const offset=Math.max(-limit,Math.min(limit,turn))*blend*blend*(3-2*blend)*(camera.userData.listenerTurn??1);
    yaw+=offset;
    // Keep the crown over the sole on previously tilted atlases.
    if(fullTilt)roll=-Math.atan(Math.sin(pitch)*Math.tan(offset));
  }
  return facing.setFromEuler(angles.set(-pitch,yaw,roll,'YXZ'));
}

export function createBillboardGroundProjector(T){
  const point=new T.Vector3(),eye=new T.Vector3(),inverse=new T.Matrix4(),sources=new WeakMap();
  return function projectBillboardFeet(mesh,camera,groundHeight){
    const geometry=mesh.geometry,positions=geometry.attributes.position;
    let source=sources.get(geometry);
    if(!source){source=Float32Array.from(positions.array);sources.set(geometry,source)}
    mesh.updateWorldMatrix(true,false);camera.getWorldPosition(eye);inverse.copy(mesh.matrixWorld).invert();
    for(let i=0;i<positions.count;i++){
      point.fromArray(source,i*3).applyMatrix4(mesh.matrixWorld);
      if(point.y<groundHeight&&eye.y>groundHeight){
        const fraction=(groundHeight-eye.y)/(point.y-eye.y);
        point.sub(eye).multiplyScalar(fraction).add(eye).applyMatrix4(inverse);
        positions.setXYZ(i,point.x,point.y,point.z);
      }else positions.setXYZ(i,source[i*3],source[i*3+1],source[i*3+2]);
    }
    positions.needsUpdate=true;geometry.computeBoundingSphere();
  };
}
