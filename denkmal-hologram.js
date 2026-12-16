const DISPLAY_MS = 8_000;
const FADE_MS = 420;
const PORTRAIT_HEIGHT = 6;

const portraitCuts = {
  kiesinger: {
    crop: [0, 16, 240, 274],
    path: "M0 211 Q27 188 52 159 L56 149 Q43 143 45 115 Q46 81 60 59 Q76 34 106 25 Q138 18 153 28 Q168 33 175 51 L181 83 Q185 93 183 96 L200 125 Q205 131 194 135 L190 146 L191 155 Q188 161 182 163 Q181 181 170 188 L205 218 L240 242 V290 H0 Z"
  },
  goppel: {
    crop: [8, 48, 224, 205],
    path: "M8 220 Q19 179 36 160 Q54 151 101 141 L100 115 Q93 109 98 99 L101 84 Q102 66 114 60 Q130 50 146 55 Q169 59 170 80 L169 103 Q178 103 171 122 L162 139 Q199 155 219 176 L231 233 V255 H8 Z"
  },
  roeder: {
    crop: [0, 0, 240, 239],
    path: "M0 189 Q16 174 49 160 Q48 155 44 154 Q39 154 34 137 Q24 125 29 108 Q29 96 37 92 L39 63 Q40 16 81 4 Q106 -4 136 3 Q159 11 168 30 Q174 51 171 81 L170 108 Q176 126 165 150 L160 169 Q223 179 240 200 V239 H0 Z"
  },
  lemke: {
    crop: [0, 19, 240, 263],
    path: "M0 230 Q11 234 36 229 Q69 201 107 181 Q102 167 100 156 L94 155 Q86 154 89 146 L101 123 Q97 117 100 108 Q111 55 146 32 Q164 21 191 29 Q221 38 226 64 Q234 81 229 102 L222 130 L240 164 V289 H0 Z"
  },
  bartram: {
    crop: [0, 17, 240, 289],
    path: "M0 235 Q61 207 89 203 Q72 193 65 171 Q60 155 58 147 L49 142 L62 120 Q59 108 64 92 L77 59 Q79 48 90 44 Q91 22 107 22 Q144 18 157 39 Q178 45 185 63 Q206 87 197 119 Q192 149 180 176 L178 195 Q190 203 206 217 L240 235 V315 H0 Z"
  }
};

export function denkmalProjectionAt(elapsedMs, profileCount, reducedMotion = false) {
  const index = Math.floor(elapsedMs / DISPLAY_MS) % profileCount;
  const phase = elapsedMs % DISPLAY_MS;
  const fade = Math.min(1, phase / FADE_MS, (DISPLAY_MS - phase) / FADE_MS);
  return {index, strength: reducedMotion ? 1 : fade * fade * (3 - 2 * fade)};
}

export function denkmalScanAt(elapsedMs, reducedMotion = false) {
  if (reducedMotion) return {yaw: 0, sweep: -1};
  const phase = elapsedMs % DISPLAY_MS;
  return {
    yaw: .36 * Math.sin((phase / DISPLAY_MS - .5) * Math.PI),
    sweep: (phase % 2600) / 2600
  };
}

function makeTexture(T, width, height) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const texture = new T.CanvasTexture(canvas);
  texture.colorSpace = T.SRGBColorSpace;
  return {texture, context: canvas.getContext("2d")};
}

function portraitTexture(T, id, image) {
  const cut = portraitCuts[id];
  if (!cut) {
    const texture = new T.Texture(image);
    texture.colorSpace = T.SRGBColorSpace;
    texture.needsUpdate = true;
    return {texture, aspect: image.naturalWidth / image.naturalHeight};
  }
  const {crop: [left, top, width, height], path} = cut;
  const {texture, context} = makeTexture(T, width * 2, height * 2);
  context.setTransform(2, 0, 0, 2, -left * 2, -top * 2);
  context.clip(new Path2D(path));
  context.drawImage(image, 0, 0, 240, image.naturalHeight * 240 / image.naturalWidth);
  return {texture, aspect: width / height};
}

function paintPlaque({texture, context}, profile) {
  context.fillStyle = "#101b1d";
  context.fillRect(0, 0, 1024, 512);
  context.strokeStyle = "#b3965b";
  context.lineWidth = 18;
  context.strokeRect(16, 16, 992, 480);
  context.lineWidth = 4;
  context.strokeRect(38, 38, 948, 436);
  context.textAlign = "center";
  context.fillStyle = "#ddc9a0";
  context.font = "bold 30px Arial, sans-serif";
  context.fillText("PERSONELLE KONTINUITÄT NACH 1945", 512, 96, 880);
  context.fillStyle = "#a8f4ec";
  context.font = "bold 84px Georgia, serif";
  context.fillText(profile.name.toLocaleUpperCase("de"), 512, 203, 900);
  context.fillStyle = "#eee7d8";
  context.font = "bold 46px Arial, sans-serif";
  context.fillText(profile.office, 512, 290, 900);
  context.font = "bold 42px Arial, sans-serif";
  context.fillText(profile.party + " · " + profile.years, 512, 350, 900);
  context.fillStyle = "#ddc9a0";
  context.font = "bold 32px Arial, sans-serif";
  context.fillText("E · GESCHICHTE LESEN UND HÖREN", 512, 431, 880);
  texture.needsUpdate = true;
}

function makeProjection(T) {
  const geometry = new T.PlaneGeometry(1, PORTRAIT_HEIGHT, 32, 32);
  const {position, uv} = geometry.attributes;
  for (let i = 0; i < position.count; i++) {
    position.setZ(i, 0.65 * Math.sin(Math.PI * uv.getX(i)) * Math.sin(Math.PI * uv.getY(i)));
  }

  const material = new T.ShaderMaterial({
    uniforms: {portrait: {value: null}, strength: {value: 1}, scanPhase: {value: 0}},
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform sampler2D portrait;
      uniform float strength;
      uniform float scanPhase;
      varying vec2 vUv;
      void main() {
        vec4 photo = texture2D(portrait, vUv);
        float tone = pow(dot(photo.rgb, vec3(0.2126, 0.7152, 0.0722)), 0.68);
        float lines = 0.90 + 0.10 * cos(vUv.y * 301.59 - scanPhase);
        float baseFade = smoothstep(0.0, 0.18, vUv.y);
        vec3 color = mix(vec3(0.009, 0.045, 0.058), vec3(0.54, 1.0, 0.93), tone);
        gl_FragColor = vec4(color * lines, photo.a * strength * baseFade * 0.92);
        #include <colorspace_fragment>
      }
    `
  });
  const mesh = new T.Mesh(geometry, material);
  mesh.name = "Denkmal portrait hologram";
  mesh.position.set(0, 4.3 + PORTRAIT_HEIGHT / 2, -0.22);
  mesh.visible = false;
  return mesh;
}

function makeBustMaterial(T) {
  return new T.ShaderMaterial({
    vertexColors: true,
    uniforms: {reveal: {value: 1}, sweep: {value: -1}},
    vertexShader: `
      #include <color_pars_vertex>
      varying vec3 vSurfaceNormal;
      varying vec3 vTowardCamera;
      varying float vHeight;
      void main() {
        #include <color_vertex>
        vec4 viewPosition = modelViewMatrix * vec4(position, 1.0);
        vSurfaceNormal = normalMatrix * normal;
        vTowardCamera = -viewPosition.xyz;
        vHeight = position.y / 6.0;
        gl_Position = projectionMatrix * viewPosition;
      }
    `,
    fragmentShader: `
      #include <color_pars_fragment>
      uniform float reveal;
      uniform float sweep;
      varying vec3 vSurfaceNormal;
      varying vec3 vTowardCamera;
      varying float vHeight;
      void main() {
        float boundary = mix(-0.15, 1.18, reveal);
        float coverage = smoothstep(-0.10, 0.02, boundary - vHeight);
        float scan = 1.0 - smoothstep(0.005, 0.063, abs(vHeight - sweep));
        // Suppress subpixel bands at street distance. Only the moving
        // reveal edge is dithered. A settled face has continuous depth.
        float resolution = 1.0 - smoothstep(0.004, 0.010, fwidth(vHeight));
        float bands = 1.0 + 0.048 * resolution * cos(vHeight * 314.16 - max(sweep, 0.0) * 9.0);
        float dither = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
        if (dither >= coverage) discard;

        vec3 surface = normalize(vSurfaceNormal);
        vec3 eye = normalize(vTowardCamera);
        vec3 key = normalize(vec3(-0.63, 0.63, 0.46));
        float diffuse = max(dot(surface, key), 0.0);
        float rim = pow(1.0 - clamp(dot(surface, eye), 0.0, 1.0), 3.2);
        float sheen = pow(max(dot(surface, normalize(key + eye)), 0.0), 20.0);
        float tone = dot(vColor.rgb, vec3(0.2126, 0.7152, 0.0722));
        float signal = tone * (0.27 + 1.18 * diffuse + 0.16 * sheen);
        float revealGlow = 1.0 - smoothstep(0.005, 0.055, abs(boundary - vHeight));
        vec3 lit = mix(vec3(0.003, 0.018, 0.035), vec3(0.35, 0.93, 0.91), signal);
        lit += vec3(0.27, 0.12, 0.10) * smoothstep(0.55, 1.0, signal);
        lit = lit * bands + vec3(0.11, 0.39, 0.42) * (rim * tone + scan * 0.22 + revealGlow * 0.48);
        // A short pool of projector light anchors the cut shoulders.
        float foot = 1.0 - smoothstep(0.0, 0.095, vHeight);
        lit += vec3(0.075, 0.34, 0.32) * foot * foot;
        gl_FragColor = vec4(lit, 1.0);
        #include <colorspace_fragment>
      }
    `
  });
}

export function createDenkmalHologram(T, parent, profiles) {
  const projection = makeProjection(T);
  const {uniforms} = projection.material;
  const bustMaterial = makeBustMaterial(T);
  const sculpture = new T.Group();
  sculpture.position.set(0, 4.3, -0.22);
  const plaque = makeTexture(T, 1024, 512);
  const plate = new T.Mesh(new T.PlaneGeometry(3.1, 1.43), new T.MeshBasicMaterial({map: plaque.texture}));
  plate.position.set(0, 2.33, 1.395);
  const emitter = new T.Mesh(
    new T.RingGeometry(1.05, 1.12, 48),
    new T.MeshBasicMaterial({color: 0x85e9de, side: T.DoubleSide})
  );
  emitter.rotation.x = -Math.PI / 2;
  emitter.position.set(0, 4.308, -0.22);
  parent.add(projection, sculpture, plate, emitter);

  const portraits = new Map();
  const busts = new Map();
  let activeIndex = -1;
  let activeBust;
  let startedAt;

  function update(now, reducedMotion) {
    startedAt ??= now;
    const elapsed = now - startedAt;
    const {index, strength} = denkmalProjectionAt(elapsed, profiles.length, reducedMotion);
    const {yaw, sweep} = denkmalScanAt(elapsed, reducedMotion);
    const profile = profiles[index];
    if (activeIndex !== index) {
      activeIndex = index;
      paintPlaque(plaque, profile);
    }

    const portrait = portraits.get(profile.id);
    uniforms.portrait.value = portrait?.texture ?? null;
    if (portrait) projection.scale.x = PORTRAIT_HEIGHT * portrait.aspect;
    uniforms.strength.value = strength;
    uniforms.scanPhase.value = reducedMotion ? 0 : (elapsed % 1800) / 1800 * 2 * Math.PI;
    const currentBust = busts.get(profile.id);
    if (activeBust !== currentBust) {
      if (activeBust) activeBust.visible = false;
      activeBust = currentBust;
      if (activeBust) activeBust.visible = true;
    }
    sculpture.rotation.y = yaw;
    bustMaterial.uniforms.reveal.value = strength;
    bustMaterial.uniforms.sweep.value = sweep;
    projection.visible = !activeBust && Boolean(uniforms.portrait.value);
  }

  return {
    update,
    setBust(id, source) {
      const bust = source.clone(true);
      const bounds = new T.Box3().setFromObject(bust);
      const size = bounds.getSize(new T.Vector3());
      const surfaces = [];
      bust.traverse(node => { if (node.isMesh) surfaces.push(node); });
      if (Math.abs(bounds.min.y) > .04 || Math.abs(size.y - PORTRAIT_HEIGHT) > .04 ||
          size.x > 6.5 || size.z < 1 || !surfaces.length ||
          surfaces.some(node => !node.geometry.getAttribute("color"))) return false;
      for (const surface of surfaces) surface.material = bustMaterial;
      bust.visible = false;
      sculpture.add(bust);
      busts.set(id, bust);
      return true;
    },
    setPortrait(id, image) { portraits.set(id, portraitTexture(T, id, image)); },
    get index() { return Math.max(0, activeIndex); },
    inspect() {
      return {
        id: profiles[Math.max(0, activeIndex)].id,
        ready: [...busts.keys(), ...portraits.keys()],
        visible: Boolean(activeBust) || projection.visible,
        mode: activeBust ? "bust" : projection.visible ? "photo" : "pending",
        strength: uniforms.strength.value,
        yaw: sculpture.rotation.y,
        sweep: bustMaterial.uniforms.sweep.value
      };
    }
  };
}
