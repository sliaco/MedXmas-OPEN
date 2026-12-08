import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import * as T from 'three';
import {gsap} from 'gsap';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';

export function createWorld(canvas, onMessage){
  const scene = new T.Scene();
  const isMobile = matchMedia('(max-width: 760px)').matches;
  const renderer = new T.WebGLRenderer({
    canvas, antialias: !isMobile, alpha: true, preserveDrawingBuffer: true,
    powerPreference: 'high-performance'
  });
  renderer.setPixelRatio(Math.min(devicePixelRatio, isMobile ? 1.5 : 2));
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = T.SRGBColorSpace;

  const camera = new T.OrthographicCamera(-6, 6, 8, -8, .1, 100);
  camera.position.set(10, 8, 14);
  camera.lookAt(0, 2.5, 0);

  // —— PMREM 程序化环境贴图（用主 renderer 生成，不私自 new）——
  const pmrem = new T.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();
  // 白天 studio 环境（模拟日光 + 暖色室内反射）
  const dayEnvTex = (() => {
    const s = new T.Scene();
    // 上半：浅蓝天空（日光感）
    const sky = new T.Mesh(
      new T.SphereGeometry(50, 32, 16),
      new T.MeshBasicMaterial({color: 0xeadcc5, side: T.BackSide})
    );
    s.add(sky);
    // 几个暖色发光块模拟 studio fill/rim 反射
    const fill1 = new T.Mesh(
      new T.SphereGeometry(8, 16, 8),
      new T.MeshBasicMaterial({color: 0xfff1d0})
    );
    fill1.position.set(-12, 6, -8); s.add(fill1);
    const rim1 = new T.Mesh(
      new T.SphereGeometry(6, 16, 8),
      new T.MeshBasicMaterial({color: 0xcfe4ff})
    );
    rim1.position.set(14, 4, 10); s.add(rim1);
    const fill2 = new T.Mesh(
      new T.SphereGeometry(5, 16, 8),
      new T.MeshBasicMaterial({color: 0xffe4b5})
    );
    fill2.position.set(8, -3, -6); s.add(fill2);
    // 用 PMREM 烘焙成 cubemap 环境贴图
    return pmrem.fromScene(s, 0.04, 1024).texture;
  })();
  // 夜晚环境（深蓝 + 暖星光点）
  const nightEnvTex = (() => {
    const s = new T.Scene();
    const sky = new T.Mesh(
      new T.SphereGeometry(50, 32, 16),
      new T.MeshBasicMaterial({color: 0x0d1a2a, side: T.BackSide})
    );
    s.add(sky);
    const star1 = new T.Mesh(
      new T.SphereGeometry(5, 16, 8),
      new T.MeshBasicMaterial({color: 0xffe8a0})
    );
    star1.position.set(-10, 8, -6); s.add(star1);
    const star2 = new T.Mesh(
      new T.SphereGeometry(3, 16, 8),
      new T.MeshBasicMaterial({color: 0xffd890})
    );
    star2.position.set(12, 5, 8); s.add(star2);
    return pmrem.fromScene(s, 0.04, 1024).texture;
  })();
  scene.environment = dayEnvTex;

  // —— 三点布光（白天）——
  // Key：太阳主光（硬光 + 阴影）
  const hemi = new T.HemisphereLight(0xfff4dc, 0xf0ead0, 1.5);
  scene.add(hemi);
  const sun = new T.DirectionalLight(0xffeac8, 3.5);
  sun.position.set(-5, 9, -4);
  sun.castShadow = true;
  sun.shadow.mapSize.set(isMobile ? 1024 : 2048, isMobile ? 1024 : 2048);
  sun.shadow.camera.near = 0.5; sun.shadow.camera.far = 40;
  Object.assign(sun.shadow.camera, {left: -8, right: 8, top: 10, bottom: -8});
  sun.shadow.bias = -.001;
  sun.shadow.radius = 3;
  scene.add(sun);

  // Fill：对面暖光（柔化暗部，不抢 Key）
  const fill = new T.DirectionalLight(0xfff0d0, 1.8);
  fill.position.set(6, 4, 3);
  scene.add(fill);

  // Rim：侧面冷光（勾边，让书本/小人从背景分出来）
  const rim = new T.DirectionalLight(0xcfe4ff, 1.5);
  rim.position.set(3, 2, 6);
  scene.add(rim);

  // —— 夜晚灯光（由 nightFX visible 控制，toggle 里改强度）——
  const nightPoint = new T.PointLight(0xffe8a0, 0, 14, 1.8);
  nightPoint.position.set(0, 4.0, 0);
  scene.add(nightPoint);
  const nightAmbient = new T.AmbientLight(0xfff0cc, 0);
  scene.add(nightAmbient);

  const mat = (c, r=.75, e=0, ei=0) =>
    new T.MeshStandardMaterial({color: c, roughness: r, emissive: e || c, emissiveIntensity: ei});
  const green = mat('#4ca566', .85);
  const dark = mat('#28714c', .9);
  const gold = mat('#d4a028', .5, 0xffaa33, .6);
  const ivory = mat('#f7f3e5', .85);
  const skin = mat('#deb99a', .85);
  const ink = mat('#314a44', .9);

  function mesh(geo, m, parent=scene, x=0, y=0, z=0){
    const o = new T.Mesh(geo, m);
    o.position.set(x, y, z);
    o.castShadow = true; o.receiveShadow = true;
    parent.add(o); return o;
  }
  function box(w, h, d, m, p, x, y, z){
    return mesh(new RoundedBoxGeometry(w, h, d, 2, Math.min(w, h, d) * .14), m, p, x, y, z);
  }
  function rod(a, b, r, m, p){
    const av = new T.Vector3(...a), bv = new T.Vector3(...b);
    const o = mesh(new T.CylinderGeometry(r, r, av.distanceTo(bv), 7), m, p);
    o.position.copy(av.clone().add(bv).multiplyScalar(.5));
    o.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), bv.sub(av).normalize());
    return o;
  }

  mesh(new T.CylinderGeometry(4.7, 4.8, .3, 80), mat('#d9e4d5'), scene, 0, -.22, 0);
  mesh(new T.CylinderGeometry(4.85, 4.85, .1, 80), mat('#9ab59a'), scene, 0, -.42, 0);

  const tree = new T.Group(); scene.add(tree);
  const foliage = new T.Group(); tree.add(foliage);
  const booksGroup = new T.Group(); scene.add(booksGroup);
  const lights = new T.Group(); tree.add(lights);

  mesh(new T.CylinderGeometry(.24, .35, 4.8, 9), mat('#7c6347'), tree, 0, 2.1, 0);

  // —— 树枝骨架 ——
  let seed = 74;
  const rand = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
  for(let l = 0; l < 8; l++){
    const y = .65 + l * .53, r = 2.5 - l * .27;
    for(let j = 0; j < 11; j++){
      const a = j / 11 * Math.PI * 2 + l * .67;
      const end = [Math.cos(a) * r, y + .05, Math.sin(a) * r];
      rod([0, y + .35, 0], end, .035, dark, foliage);
      for(let k = 1; k < 6; k++){
        const f = k / 6;
        const cx = end[0] * f, cz = end[2] * f;
        for(let s = -1; s <= 1; s += 2){
          const ba = a + s * .65;
          rod([cx, y + .23, cz],
              [cx + Math.cos(ba) * .5, y + .12, cz + Math.sin(ba) * .5],
              .018, green, foliage);
        }
      }
      for(let k = 0; k < 10; k++){
        const f = .25 + rand() * .75;
        const twig = mesh(
          new T.ConeGeometry(.065 + rand() * .04, .55, 7),
          rand() > .5 ? green : dark,
          foliage,
          end[0] * f + (rand() - .5) * .3,
          y + .2 + rand() * .2,
          end[2] * f + (rand() - .5) * .3
        );
        twig.rotation.z = Math.cos(a) * .9;
        twig.rotation.x = Math.sin(a) * -.9;
      }
    }
  }

  // —— 针叶 InstancedMesh ——
  const needleCount = isMobile ? 11000 : 18000;
  const needleMesh = new T.InstancedMesh(
    new T.ConeGeometry(.012, .24, 3),
    mat('#2d964e', .7), needleCount
  );
  const dummy = new T.Object3D();
  let ni = 0;
  for(let l = 0; l < 8; l++){
    const y = .65 + l * .53, r = 2.5 - l * .27;
    for(let j = 0; j < 11; j++){
      const a = j / 11 * Math.PI * 2 + l * .67;
      for(let k = 0; k < (isMobile ? 125 : 205); k++){
        if(ni >= needleCount) break;
        const f = .18 + rand() * .85, side = rand() - .5;
        dummy.position.set(
          Math.cos(a) * r * f + Math.cos(a + Math.PI/2) * side * .65,
          y + .1 + rand() * .27,
          Math.sin(a) * r * f + Math.sin(a + Math.PI/2) * side * .65
        );
        dummy.rotation.set(Math.sin(a) * -.8 + side, 0, Math.cos(a) * .8);
        dummy.scale.setScalar(.7 + rand() * .7);
        dummy.updateMatrix();
        needleMesh.setMatrixAt(ni, dummy.matrix);
        needleMesh.setColorAt(ni++, new T.Color().setHSL(.36 + rand() * .035, .42 + rand() * .22, .17 + rand() * .13));
      }
    }
  }
  needleMesh.count = ni;
  needleMesh.castShadow = true;
  foliage.add(needleMesh);

  // —— 灯泡串 ——
  const bulbMat = new T.MeshStandardMaterial({
    color: 0xffd382, emissive: 0xffae33, emissiveIntensity: 2
  });
  const socketMat=mat('#866f42',.65);
  let previousBulb = null;
  for(let i = 0; i < 95; i++){
    const f = i / 94, y = .65 + f * 4.2;
    const r = 2.58 - f * 2.12;
    const a = f * Math.PI * 2 * 5.2;
    const bulb = mesh(
      new T.SphereGeometry(.048, 12, 10), bulbMat, lights,
      Math.cos(a) * r, y, Math.sin(a) * r
    );
    bulb.scale.set(.82,1.22,.82);
    mesh(new T.CylinderGeometry(.026,.029,.036,10),socketMat,lights,bulb.position.x,bulb.position.y+.058,bulb.position.z);
    if(previousBulb) rod(previousBulb, bulb.position.toArray(), .009, dark, lights);
    previousBulb = bulb.position.toArray();
  }

  function mergeStatic(group){
    const batches = new Map();
    for(const o of [...group.children]){
      if(!o.isMesh || o.isInstancedMesh || Array.isArray(o.material)) continue;
      o.updateMatrix();
      const geometry = o.geometry.clone().applyMatrix4(o.matrix);
      if(!batches.has(o.material)) batches.set(o.material, []);
      batches.get(o.material).push(geometry);
      o.geometry.dispose();
      group.remove(o);
    }
    for(const [material, geometries] of batches){
      const geometry = mergeGeometries(geometries, false);
      if(geometry) mesh(geometry, material, group);
      geometries.forEach(g => g.dispose());
    }
  }
  mergeStatic(foliage);
  mergeStatic(lights);

  // —— 点灯仪式：四层可逐层点亮的灯串（独立于静态灯串，不参与合并）——
  const ceremonyLayers = [];
  const ceremonyLight = new T.PointLight(0xffc46b, 0, 10, 1.7);
  ceremonyLight.position.set(0, 3.2, 0);
  tree.add(ceremonyLight);
  for(let layer = 0; layer < 4; layer++){
    const g = new T.Group();
    g.visible = false;
    tree.add(g);
    const count = 16;
    const yBase = 1.0 + layer * .92;
    const radius = 2.62 - layer * .41;
    for(let i = 0; i < count; i++){
      const a = i / count * Math.PI * 2 + layer * .37;
      // 点亮的灯泡用 Basic 材质，保证在夜景里真的「发光」，不被色调映射压暗
      const bulbMat = new T.MeshBasicMaterial({color: 0xffdf9a});
      const bulb = new T.Mesh(new T.SphereGeometry(.075, 9, 9), bulbMat);
      bulb.position.set(
        Math.cos(a) * radius,
        yBase + Math.sin(a * 2.3 + layer) * .12,
        Math.sin(a) * radius
      );
      g.add(bulb);
    }
    const wire = new T.Mesh(
      new T.TorusGeometry(radius, .012, 5, 96),
      new T.MeshStandardMaterial({
        color: 0xd4a028, emissive: 0xffaa33, emissiveIntensity: .12, roughness: .5
      })
    );
    wire.rotation.x = Math.PI / 2;
    wire.position.y = yBase;
    g.add(wire);
    ceremonyLayers.push(g);
  }

  function lightLayer(i){
    const g = ceremonyLayers[i];
    if(!g || g.userData.lit) return false;
    g.userData.lit = true;
    g.visible = true;
    g.children.forEach((b, j) => {
      const isWire = b.geometry?.type === 'TorusGeometry';
      if(b.material?.emissive) gsap.to(b.material, {
        emissiveIntensity: isWire ? .9 : 3.4,
        duration: .7,
        delay: j * .035
      });
      b.scale.setScalar(.15);
      gsap.to(b.scale, {
        x: 1, y: 1, z: 1, duration: .5,
        delay: j * .035, ease: 'back.out(2.4)'
      });
    });
    gsap.to(ceremonyLight, {intensity: .9 * (i + 1), duration: .8});
    return true;
  }

  function resetLights(){
    ceremonyLayers.forEach(g => {
      g.userData.lit = false;
      g.visible = false;
      g.children.forEach(b => {
        if(b.material?.emissive){
          gsap.killTweensOf(b.material);
          b.material.emissiveIntensity = b.geometry?.type === 'TorusGeometry' ? .12 : 0;
        }
        gsap.killTweensOf(b.scale);
        b.scale.setScalar(1);
      });
    });
    gsap.killTweensOf(ceremonyLight);
    ceremonyLight.intensity = 0;
  }

  // —— 树顶金星 ——
  const starShape = new T.Shape();
  for(let i = 0; i < 10; i++){
    const a = i * Math.PI / 5 + Math.PI / 2;
    const r = i % 2 ? .22 : .49;
    const x = Math.cos(a) * r, y = Math.sin(a) * r;
    i ? starShape.lineTo(x, y) : starShape.moveTo(x, y);
  }
  starShape.closePath();
  const star = mesh(
    new T.ExtrudeGeometry(starShape, {
      depth: .12, bevelEnabled: true, bevelThickness: .04,
      bevelSize: .04, bevelSegments: 2, steps: 1
    }),
    gold, tree, 0, 5.22, 0
  );

  // —— 封面生成 ——
  function cover(b){
    const c = document.createElement('canvas');
    c.width = 768; c.height = 1024;
    const x = c.getContext('2d');
    x.imageSmoothingEnabled = true;
    x.imageSmoothingQuality = 'high';
    x.fillStyle = b.color;
    x.fillRect(0, 0, 768, 1024);
    x.fillStyle = '#ffffff1a';
    x.fillRect(40, 0, 16, 1024);
    x.strokeStyle = '#ffffff66';
    x.lineWidth = 2;
    x.strokeRect(90, 110, 588, 800);
    x.fillStyle = '#fff9df';
    x.font = '36px "Microsoft YaHei", sans-serif';
    x.fillText('MEDXMAS', 126, 175);
    x.font = 'bold 86px "Microsoft YaHei", sans-serif';
    [...b.title].forEach((v, i) =>
      x.fillText(v, 184 + i % 4 * 98, 390 + Math.floor(i / 4) * 116)
    );
    x.font = '30px "Microsoft YaHei", sans-serif';
    x.fillText('MEDICAL KNOWLEDGE', 130, 844);

    const tex = new T.CanvasTexture(c);
    tex.colorSpace = T.SRGBColorSpace;
    tex.anisotropy = 8;
    tex.magFilter = T.LinearFilter;
    tex.minFilter = T.LinearMipmapLinearFilter;
    tex.generateMipmaps = true;

    const material = new T.MeshStandardMaterial({
      map: tex, roughness: .55, metalness: .0,
      emissive: 0x000000, emissiveIntensity: 0
    });

    if(b.coverUrl){
      new T.TextureLoader().load(b.coverUrl,
        t => {
          t.colorSpace = T.SRGBColorSpace;
          t.anisotropy = 8;
          t.minFilter = T.LinearMipmapLinearFilter;
          t.generateMipmaps = true;
          material.map = t;
          material.needsUpdate = true;
        },
        undefined,
        () => onMessage('封面加载失败')
      );
    }
    return material;
  }

  function makeBook(b, p=scene, x=0, y=0, z=0, scale=1){
    const g = new T.Group();
    if(p) p.add(g);
    g.position.set(x, y, z);
    g.scale.setScalar(scale);
    const paper = new T.Group(); g.add(paper);
    box(1.02, .14, 1.4, ivory, paper, 0, 0, 0);
    // Fine page edges and a rounded cloth spine give the book a physical silhouette.
    const edge = mat('#c9bda3', .95);
    for(let i=0;i<6;i++){
      box(1.012, .002, .003, edge, paper, 0, -.055+i*.022, .701);
      box(.003, .002, 1.39, edge, paper, .511, -.055+i*.022, 0);
    }
    box(.065, .2, 1.45, mat(b.color, .82), g, -.525, 0, 0);
    box(.075, .004, .19, mat('#b74b43'), g, .27, -.06, .77);
    box(1.09, .035, 1.46, mat(b.color), g, 0, -.085, 0);
    box(1.09, .035, 1.46,
        [mat(b.color), mat(b.color), cover(b), mat(b.color), mat(b.color), mat(b.color)],
        g, 0, .085, 0);
    return g;
  }

  // —— 小人 ——
  const people = [];
  function person(x, z, task){
    const g = new T.Group(); scene.add(g);
    g.position.set(x, 0, z);
    const arms = [], legs = [];
    const hair = mat(task === 'measure' ? '#73533d' : '#39332e', .95);
    const seam = mat('#d8d8cb', .95);

    mesh(new T.CylinderGeometry(.12, .19, .43, 14), ivory, g, 0, .46, 0);
    box(.13, .18, .11, mat('#5b8b79'), g, 0, .58, .07);
    for(const side of [-1,1]){
      const lapel=box(.067,.19,.025,ivory,g,side*.061,.59,.113);
      lapel.rotation.z=side*-.3;
    }
    for(let i=0;i<3;i++) mesh(new T.SphereGeometry(.012,8,6),seam,g,.025,.49-i*.065,.155);
    box(.075,.055,.014,mat('#b4c9bd'),g,-.085,.55,.13);
    box(.049,.016,.016,ivory,g,-.085,.56,.141);
    rod([-.11,.44,.145],[-.04,.44,.145],.004,seam,g);

    for(const side of [-1, 1]){
      const leg = new T.Group(); g.add(leg);
      leg.position.set(side * .085, .23, 0);
      mesh(new T.CapsuleGeometry(.045, .19, 4, 8), ink, leg, 0, -.10, 0);
      mesh(new T.SphereGeometry(.065, 10, 8), ink, leg, 0, -.22, .035)
        .scale.set(1, .55, 1.6);
      legs.push(leg);

      const arm = new T.Group(); g.add(arm);
      arm.position.set(side * .16, .63, 0);
      mesh(new T.CapsuleGeometry(.055, .23, 4, 8), ivory, arm, side * .015, -.15, 0);
      mesh(new T.SphereGeometry(.049, 10, 8), skin, arm, side * .015, -.31, 0);
      arms.push(arm);

      box(.075, .075, .02, mat('#deded1'), g, side * .09, .41, .13);
    }

    const head = new T.Group(); g.add(head); head.position.y = .85;
    mesh(new T.SphereGeometry(.15, 16, 12), skin, head, 0, 0, 0);
    mesh(new T.SphereGeometry(.155, 16, 10, 0, Math.PI * 2, 0, 1.45),
        hair, head, 0, .035, 0);
    for(let i=0;i<5;i++){
      const lock=mesh(new T.SphereGeometry(.055,10,8),hair,head,(i-2)*.047,.105,.075);
      lock.scale.set(1,.65,1.2);
    }
    for(const side of [-1,1]){
      mesh(new T.SphereGeometry(.035,10,8),skin,head,side*.146,-.005,0);
      mesh(new T.SphereGeometry(.027,10,8),mat('#ce927d'),head,side*.09,-.043,.119).scale.set(1,.4,.25);
    }
    const smile=mesh(new T.TorusGeometry(.032,.004,5,16,Math.PI),ink,head,0,-.045,.144);
    smile.rotation.z=Math.PI;
    for(const x of [-.052, .052])
      mesh(new T.SphereGeometry(.012, 6, 6), ink, head, x, .007, .139);
    mesh(new T.SphereGeometry(.025, 8, 8), skin, head, 0, -.022, .145);

    const stetho = mesh(
      new T.TorusGeometry(.074, .012, 5, 16, Math.PI), ink, g, 0, .58, .13
    );
    stetho.rotation.z = Math.PI;
    mesh(new T.SphereGeometry(.026, 7, 7), gold, g, .07, .48, .15);

    if(task === 'wave' || task === 'lift'){
      mesh(new T.ConeGeometry(.13, .25, 12), mat('#b85140'), head, 0, .22, 0);
      mesh(new T.TorusGeometry(.125, .028, 6, 16), ivory, head, 0, .11, 0)
        .rotation.x = Math.PI / 2;
      mesh(new T.SphereGeometry(.04, 8, 8), ivory, head, 0, .36, 0);
    }
    if(task === 'carry') arms.forEach(a => a.rotation.x = -.4);

    g.userData = {worker: true, task};
    people.push({g, legs, arms, head, x, z, task, busyUntil: 0});
    return g;
  }

  person(-2.6, 1.65, 'carry');
  person(-1.25, 1.65, 'carry');
  person(2.45, 1.4, 'measure');
  person(.4, 3.2, 'wave');
  person(-3, -.6, 'lift');

  // —— 吊车 & 梯子 ——
  const crane = new T.Group(); scene.add(crane);
  crane.position.set(-3.1, 0, -1.2);
  box(.7, .16, .75, gold, crane, 0, .03, 0);
  rod([0, 0, 0], [0, 5.4, 0], .09, gold, crane);
  rod([0, 5.4, 0], [2.3, 5.4, 0], .07, gold, crane);
  rod([0, 4.5, 0], [2.3, 5.4, 0], .025, ink, crane);
  rod([1.9, 5.4, 0], [1.9, 3.8, 0], .012, ink, crane);
  const lifted = makeBook(
    {title: '圣诞知识补给', color: '#a88195'}, crane, 1.9, 3.75, 0, .72
  );

  for(const x of [2.6, 3.1]) rod([x, 0, .2], [x, 3.3, -.7], .035, gold, scene);
  for(let i = 0; i < 10; i++)
    rod([2.6, i * .32, .2 - i * .087],
        [3.1, i * .32, .2 - i * .087],
        .025, ivory, scene);

  // —— 礼盒 ——
  const red = mat('#ac4e42'), ribbon = mat('#e4b85c'), snow = mat('#f7f3e8');
  function present(x, z, size, color){
    const g = new T.Group(); scene.add(g);
    g.position.set(x, size/2, z);
    box(size, size, size, mat(color), g, 0, 0, 0);
    box(size + .03, .045, size + .03, mat(color), g, 0, size/2, 0);
    box(.08, size + .06, size + .045, ribbon, g, 0, 0, 0);
    box(size + .04, size + .06, .08, ribbon, g, 0, 0, 0);
    for(const side of [-1, 1]){
      const bow = mesh(new T.TorusGeometry(size * .15, .025, 6, 16), ribbon, g, side * size * .13, size * .65, 0);
      bow.rotation.x = .8; bow.rotation.z = side * .55;
    }
    return g;
  }
  present(-2.9, 2.5, .55, '#a8483d');
  present(2.7, 2.25, .45, '#527d62');
  present(3.2, 1.9, .32, '#b69b5b');
  present(-3.4, 1.2, .37, '#a8483d');

  // —— 雪人 / 书桌 / 机器 ——
  for(const [r, y] of [[.28, .24], [.21, .64]])
    mesh(new T.SphereGeometry(r, 16, 12), snow, scene, 3.6, y, -.8);
  for(const x of [3.53, 3.67])
    mesh(new T.SphereGeometry(.024, 6, 6), ink, scene, x, .69, -.6);
  mesh(new T.ConeGeometry(.2, .35, 12), red, scene, 3.6, .98, -.8);
  box(.37, .055, .35, ivory, scene, 3.6, .82, -.8);

  const table = new T.Group(); scene.add(table);
  table.position.set(-2.8, 0, 2.65);
  box(1, .09, .55, mat('#a6815b'), table, 0, .44, 0);
  for(const x of [-.4, .4]) box(.06, .44, .4, mat('#856a50'), table, x, .21, 0);

  const mug = mesh(new T.CylinderGeometry(.09, .075, .15, 12), red, table, .2, .57, 0);
  mesh(new T.TorusGeometry(.065, .02, 6, 12), red, table, .29, .57, 0);

  const robot = new T.Group(); scene.add(robot);
  robot.position.set(2.9, 0, 2.8);
  mesh(new T.CapsuleGeometry(.16, .18, 5, 12), mat('#d1dacf'), robot, 0, .31, 0);
  box(.27, .17, .1, mat('#375e61'), robot, 0, .41, .13);
  for(const x of [-.075, .075])
    mesh(new T.SphereGeometry(.025, 7, 7), gold, robot, x, .43, .19);
  robot.visible = false;

  const ornament = new T.Group(); tree.add(ornament);
  ornament.position.set(0, 5.22, 0); ornament.visible = false;

  // —— 夜晚专属 ——
  const nightFX = new T.Group(); scene.add(nightFX); nightFX.visible = false;

  const topSpot = new T.SpotLight(0xffd890, 5.5, 18, Math.PI/6, 0.35, 1.2);
  topSpot.position.set(0, 8, 2);
  topSpot.target.position.set(0, 2.5, 0);
  nightFX.add(topSpot); nightFX.add(topSpot.target);

  const bookSpot = new T.SpotLight(0xfff0c0, 4.8, 12, Math.PI/4, .4, 1.0);
  bookSpot.position.set(0, 5.2, 0);
  bookSpot.target.position.set(0, 2.2, 0);
  nightFX.add(bookSpot); nightFX.add(bookSpot.target);

  const rimSpot = new T.SpotLight(0x6ab8e8, 3.5, 12, Math.PI/5, 0.4, 1.5);
  rimSpot.position.set(4, .3, -3);
  rimSpot.target.position.set(0, 2.5, 0);
  nightFX.add(rimSpot); nightFX.add(rimSpot.target);

  const groundLights = [];
  for(let i = 0; i < 8; i++){
    const a = i / 8 * Math.PI * 2 + .4;
    const r = 3.2 + Math.sin(i) * .3;
    const g = new T.Group();
    g.position.set(Math.cos(a) * r, .15, Math.sin(a) * r);
    const bulb = mesh(
      new T.SphereGeometry(.06, 10, 10),
      new T.MeshStandardMaterial({color: 0xffe0a0, emissive: 0xffaa33, emissiveIntensity: 3}),
      g
    );
    nightFX.add(g); groundLights.push(g);
  }

  // —— 烟花 ——
  const fireworks = [];
  const fireColors = [0xff5566, 0xffd84a, 0x66e0ff, 0xff88cc, 0x88ff88, 0xffa040, 0xb488ff];
  for(let i = 0; i < 40; i++){
    const mat2 = new T.MeshBasicMaterial({color: fireColors[i % fireColors.length]});
    const b = mesh(
      new T.SphereGeometry(.08, 8, 8), mat2, nightFX,
      (Math.random() - .5) * 12, 5 + Math.random() * 5, (Math.random() - .5) * 12
    );
    b.userData = {
      baseY: b.position.y, speed: .3 + Math.random() * .7,
      phase: Math.random() * Math.PI * 2,
      exploding: false, expireAt: 0
    };
    fireworks.push(b);
  }

  // 爆炸粒子池
  const sparks = [];
  for(let i = 0; i < 120; i++){
    const mat2 = new T.MeshBasicMaterial({
      color: fireColors[i % fireColors.length], transparent: true, opacity: 0
    });
    const s = mesh(new T.SphereGeometry(.04, 6, 6), mat2, nightFX);
    s.visible = false;
    s.userData = {vx: 0, vy: 0, vz: 0, life: 0};
    sparks.push(s);
  }

  // —— 全局状态 ——
  let treeHeight = .62, activeAction = 'idle', spinRate = 0, lastFrame = 0;
  let lastInteraction = performance.now(), activity = 0;
  let selected = [], night = false, heightMultiplier = 1;

  // —— 装饰 ——
  function decorate(kind){
    while(ornament.children.length){
      const o = ornament.children[0];
      o.geometry?.dispose();
      ornament.remove(o);
    }
    star.visible = kind === 'star';
    ornament.visible = kind !== 'star';
    if(kind === 'orb'){
      mesh(
        new T.SphereGeometry(.34, 20, 16),
        new T.MeshStandardMaterial({color: '#85b7c3', emissive: '#67b9c4', emissiveIntensity: .4, roughness: .3}),
        ornament
      );
      mesh(new T.TorusGeometry(.4, .025, 6, 32), gold, ornament).rotation.x = .7;
    } else if(kind === 'lucky'){
      const c = document.createElement('canvas');
      c.width = 256; c.height = 160;
      const x = c.getContext('2d');
      x.fillStyle = '#f8de8c'; x.fillRect(0, 0, 256, 160);
      x.fillStyle = '#925b37';
      x.font = 'bold 118px serif'; x.textAlign = 'center';
      x.fillText('60', 128, 122);
      const t = new T.CanvasTexture(c);
      mesh(new T.PlaneGeometry(.92, .58),
          new T.MeshStandardMaterial({map: t, side: T.DoubleSide}),
          ornament, 0, 0, 0);
    } else if(kind === 'heart'){
      const h = new T.Shape();
      h.moveTo(0, -.35);
      h.bezierCurveTo(-.8, .1, -.42, .7, 0, .32);
      h.bezierCurveTo(.42, .7, .8, .1, 0, -.35);
      mesh(new T.ExtrudeGeometry(h, {
        depth: .12, bevelEnabled: true, bevelSize: .05,
        bevelThickness: .04, bevelSegments: 3, steps: 1
      }), red, ornament);
    }
  }

  function react(action='wave'){
    lastInteraction = performance.now();
    activeAction = action;
    activity++;
    const p = people[activity % people.length];
    p.busyUntil = performance.now() + 1800;

    gsap.killTweensOf(p.g.position); gsap.killTweensOf(p.g.rotation);
    gsap.to(p.g.rotation, {y: p.g.rotation.y + .5, duration: .3, yoyo: true, repeat: 1});

    if(['carry', 'sort', 'plan', 'read'].includes(action)){
      gsap.to(p.g.position, {x: p.x + .55, duration: .5, yoyo: true, repeat: 1});
      p.arms.forEach(a => gsap.to(a.rotation, {x: -1.5, duration: .3, yoyo: true, repeat: 1}));
    } else if(['sleep', 'rest'].includes(action)){
      gsap.to(p.g.rotation, {z: .65, duration: .5, yoyo: true, repeat: 1});
      gsap.to(p.g.position, {y: -.1, duration: .5, yoyo: true, repeat: 1});
    } else if(action === 'robot'){
      robot.visible = true;
      gsap.fromTo(robot.position, {y: .7}, {y: 0, duration: .8, ease: 'bounce.out'});
      p.arms.forEach(a => gsap.to(a.rotation, {x: -1.7, duration: .25, yoyo: true, repeat: 3}));
    } else {
      p.arms.forEach((a, i) =>
        gsap.to(a.rotation, {z: (i ? 1 : -1) * 2.1, x: -.6, duration: .25, yoyo: true, repeat: 3})
      );
      gsap.to(p.g.position, {y: .25, duration: .25, yoyo: true, repeat: 3});
    }

    if(['star', 'lucky', 'orb', 'heart'].includes(action)) decorate(action);
    if(action === 'celebrate') spin(1.5);
  }

  function spin(turns=1.5){
    gsap.killTweensOf(tree.rotation);
    return gsap.to(tree.rotation, {
      y: tree.rotation.y + Math.PI * 2 * turns,
      duration: Math.max(2.8, turns * 2.5),
      ease: 'power2.inOut'
    });
  }

  function planWalk(p, i){
    const sx = p.g.position.x, sz = p.g.position.z;
    const ox = p.x, oz = p.z;
    const dx = (Math.random() - .5) * 2.5, dz = (Math.random() - .5) * 2.5;
    const now = performance.now();
    const duration = 2200 + Math.random() * 800;
    const restUntil = now + duration + 1800 + Math.random() * 2200; // 走 2.2-3s，休息 1.8-4s
    walkPlan[i] = {
      startX: sx, startZ: sz,
      targetX: Math.max(-4.5, Math.min(4.5, ox + dx)),
      targetZ: Math.max(-4.5, Math.min(4.5, oz + dz)),
      walkStart: now,
      walkEnd: now + duration,
      restUntil
    };
  }
  const walkPlan = [];
  for(let i = 0; i < 5; i++) planWalk(people[i], i);

  function update(bs){
    selected = bs;
    const count = bs.length;
    // 报告始终使用真实本数；视觉上不足 44 本时循环所选教材，保证树冠饱满。
    const visualCount = count ? Math.max(count, 44) : 0;
    canvas.dataset.bookCount = String(count);
    canvas.dataset.displayBookCount = String(visualCount);
    treeHeight = (1.05 + Math.sqrt(count / 25) * .48) * heightMultiplier;
    canvas.dataset.artHeight = (5.7 * treeHeight).toFixed(3);
    gsap.to(tree.scale, {
      y: treeHeight, x: .84 + treeHeight * .16, z: .84 + treeHeight * .16,
      duration: 1, ease: 'power2.out'
    });
    gsap.to(crane.scale, {y: Math.max(.78, treeHeight), duration: 1});
    nightPoint.position.y = 4 * treeHeight;
    topSpot.position.y = Math.max(8, 5.7 * treeHeight + 1.2);
    topSpot.target.position.y = 2.5 * treeHeight;
    bookSpot.position.y = 5.2 * treeHeight;
    bookSpot.target.position.y = 2.2 * treeHeight;
    rimSpot.target.position.y = 2.5 * treeHeight;
    react('carry');

    // 重复教材共享几何体、材质与封面纹理，避免手机上成倍占用显存。
    const geometries = new Set(), materials = new Set(), textures = new Set();
    while(booksGroup.children.length){
      const g = booksGroup.children[0];
      gsap.killTweensOf(g.position);
      g.traverse(o => {
        if(o.isMesh){
          geometries.add(o.geometry);
          (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => {
            materials.add(m);
            if(m.map) textures.add(m.map);
          });
        }
      });
      booksGroup.remove(g);
    }
    textures.forEach(t => t.dispose());
    materials.forEach(m => m.dispose());
    geometries.forEach(g => g.dispose());

    const templates = new Map();
    for(let i = 0; i < visualCount; i++){
      const b = bs[i % count];
      let g;
      if(templates.has(b.id)){
        g = templates.get(b.id).clone(true);
        booksGroup.add(g);
      }else{
        g = makeBook(b, booksGroup);
        templates.set(b.id, g);
      }
      const f = visualCount > 1 ? i / (visualCount - 1) : .2;
      const y = .82 + f * 3.35;
      const r = 2.68 - f * 1.72;
      const a = i * 2.399 + .7;
      g.position.set(Math.cos(a) * r, y, Math.sin(a) * r);
      g.userData.bookScale = .87 - f * .27;
      g.scale.setScalar(g.userData.bookScale);
      g.rotation.order = 'YXZ';
      g.rotation.y = Math.PI / 2 - a;
      g.rotation.x = (60 + (i * 13 + 7) % 21) * Math.PI / 180;
      g.rotation.z = ((i * 7) % 15 - 7) * Math.PI / 180;
      g.userData.tiltDegrees = 60 + (i * 13 + 7) % 21;
      g.userData.layout = g.position.clone();
      const dest = g.position.y;
      g.position.y += 2;
      gsap.to(g.position, {
        y: dest, duration: 1.2,
        delay: Math.min(i * .035, .5), ease: 'bounce.out'
      });
    }
  }

  // —— 交互 ——
  const ray = new T.Raycaster(), pointer = new T.Vector2();
  let dragging = false, lastX = 0, delta = 0;
  canvas.addEventListener('pointerdown', e => {
    if(e.button!==0) return;
    gsap.killTweensOf(tree.rotation);
    dragging = true; lastX = e.clientX; delta = 0;
    canvas.setPointerCapture?.(e.pointerId);
    lastInteraction=performance.now();
  });
  canvas.addEventListener('pointercancel',()=>{dragging=false;});
  canvas.addEventListener('pointermove', e => {
    if(dragging){
      const d = e.clientX - lastX;
      delta += Math.abs(d);
      tree.rotation.y += d * .008;
      lastX = e.clientX;
    }
  });
  window.addEventListener('pointerup', e => {
    if(!dragging) return;
    dragging = false;
    if(delta < 5){
      const r = canvas.getBoundingClientRect();
      pointer.set((e.clientX - r.left) / r.width * 2 - 1,
                  -(e.clientY - r.top) / r.height * 2 + 1);
      ray.setFromCamera(pointer, camera);
      const hits = ray.intersectObjects(people.map(p => p.g), true);
      if(hits.length){
        const g = hits[0].object.parent;
        gsap.to(g.rotation, {z: .18, yoyo: true, repeat: 3, duration: .15});
        onMessage('白大褂小队：知识已送达，记得给自己放个假！');
      } else {
        spin(1.5);
        onMessage('树已转动：每一本努力，都值得被看见。');
      }
    }
  });

  function resize(){
    const w = canvas.clientWidth, h = canvas.clientHeight;
    renderer.setSize(w, h, false);
    // 跟随 mobile 状态动态调 DPR（避免手机上 3x devicePixelRatio 时 2x 也卡死）
    const mob = matchMedia('(max-width: 760px)').matches;
    renderer.setPixelRatio(Math.min(devicePixelRatio, mob ? 1.5 : 2));
    // Orthographic half 根据宽高比调：越宽越收，越高越放
    const aspect = w / h;
    const half = aspect < 1 ? 6.8 : aspect < 1.3 ? 6.2 : 5.6;
    camera.left = -half * aspect; camera.right = half * aspect;
    camera.top = half; camera.bottom = -half;
    camera.updateProjectionMatrix();
  }
  new ResizeObserver(resize).observe(canvas); resize();

  const tourState={active:false,y:0,zoom:1};
  let stage = 0;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const start = performance.now();

  // —— 渲染循环 ——
  renderer.setAnimationLoop(() => {
    const t = (performance.now() - start) / 1000;
    const frameNow = performance.now();
    const dt = lastFrame ? Math.min(.06, (frameNow - lastFrame) / 1000) : 0;
    lastFrame = frameNow;
    if(spinRate) tree.rotation.y += spinRate * dt;
    // Height changes move books with the branches, but never stretch their covers.
    for(const book of booksGroup.children){
      const size=book.userData.bookScale || .8;
      book.scale.setScalar(size);
      if(book.userData.layout){
        const v=book.userData.layout;
        book.position.set(v.x*tree.scale.x,v.y*tree.scale.y,v.z*tree.scale.z);
      }
    }
    if(!reduced){
      const now = performance.now();

      // 小人动作
      people.forEach((p, i) => {
        const busy = now < p.busyUntil;
        const wp = walkPlan[i];
        let autoWalking = false;
        if(wp){
          if(now < wp.walkEnd){
            // 正在走：插值移动 + 摆腿
            const pr = Math.max(0, (now - wp.walkStart) / (wp.walkEnd - wp.walkStart));
            p.g.position.x = wp.startX + (wp.targetX - wp.startX) * pr;
            p.g.position.z = wp.startZ + (wp.targetZ - wp.startZ) * pr;
            p.g.rotation.y = Math.atan2(wp.targetX - wp.startX, wp.targetZ - wp.startZ);
            autoWalking = true;
          } else if(now >= wp.restUntil){
            // 休息够了 → 计划下一段
            planWalk(p, i);
          }
          // else: 还在 restUntil 之前 → 站着不动
        }
        const walking = busy || autoWalking;
        p.legs.forEach((l, j) =>
          l.rotation.x = walking ? Math.sin(t * 8 + i + j * Math.PI) * .4 : 0
        );
        p.head.rotation.y = Math.sin(t * .8 + i) * .12;
        if(!walking){
          p.g.position.y = Math.sin(t * 2 + i) * .009;
          if(now - lastInteraction > 18000){
            p.g.rotation.z = Math.sin(t * .5 + i) * .08;
            p.arms.forEach(a => a.rotation.x = -.4);
          }
        }
      });

      lifted.position.y = 3.75 + Math.sin(t) * .14;
      star.rotation.y = Math.sin(t * .4) * .15;
      star.material.emissiveIntensity = night ? 2.2 + Math.sin(t * 2) * .3 : .25;
      camera.position.x = 10;

      // —— NIGHT FX ——
      if(night){
        // 烟花上升 + 爆炸
        fireworks.forEach((b, i) => {
          const ud = b.userData;
          if(!ud.exploding){
            b.position.y = ud.baseY + 2 + Math.sin(t * ud.speed + ud.phase) * .3;
            if(b.position.y > ud.baseY + 3.5){
              ud.exploding = true;
              ud.expireAt = now + 800;
              const available = sparks.filter(s => !s.visible);
              for(let k = 0; k < 8 && k < available.length; k++){
                const s = available[k];
                s.visible = true;
                s.position.copy(b.position);
                s.material.opacity = 1;
                s.userData = {
                  vx: (Math.random() - .5) * .06,
                  vy: (Math.random() - .5) * .06 + .02,
                  vz: (Math.random() - .5) * .06,
                  life: 0, maxLife: 600 + Math.random() * 400
                };
              }
              b.visible = false;
            }
          } else if(now > ud.expireAt){
            ud.baseY = 5 + Math.random() * 5;
            ud.exploding = false;
            b.visible = true;
            ud.phase = Math.random() * Math.PI * 2;
            ud.speed = .3 + Math.random() * .7;
          }
        });

        // sparks 扩散淡出
        sparks.forEach(s => {
          if(!s.visible) return;
          const ud = s.userData;
          ud.life += 16;
          s.position.x += ud.vx;
          s.position.y += ud.vy;
          s.position.z += ud.vz;
          ud.vy -= .0008;
          const fade = 1 - ud.life / ud.maxLife;
          s.material.opacity = Math.max(0, fade);
          if(ud.life >= ud.maxLife){ s.visible = false; s.material.opacity = 0; }
        });

        // 树冠中心暖光点光源微微呼吸
        nightPoint.intensity = 6.4 + Math.sin(t * 2.2) * .6;

        groundLights.forEach((g, i) => {
          const b = g.children[0];
          b.material.emissiveIntensity = 2.5 + Math.sin(t * 3 + i * 1.3) * 1.5;
        });
        topSpot.intensity = 7.0 + Math.sin(t * 2) * .8;
        bookSpot.intensity = 6.5 + Math.sin(t * 1.8 + .5) * .8;
        rimSpot.intensity = 4.2 + Math.sin(t * 2.4 + 1) * .6;
      }
    }

    camera.lookAt(0, tourState.active?tourState.y:Math.max(2.35, 5.7 * treeHeight * .5) + stage * .015, 0);
    camera.zoom=tourState.zoom;camera.updateProjectionMatrix();
    booksGroup.rotation.y = tree.rotation.y;
    renderer.render(scene, camera);
  });

  // —— 暴露调试器到 window（dev 临时调参数用）——
  window.__medxmasDebug = {
    set exposure(v){ renderer.toneMappingExposure = v; },
    get exposure(){ return renderer.toneMappingExposure; },
    set hemi(v){ hemi.intensity = v; },
    get hemi(){ return hemi.intensity; },
    set sun(v){ sun.intensity = v; },
    get sun(){ return sun.intensity; },
    set fill(v){ fill.intensity = v; },
    get fill(){ return fill.intensity; },
    set rim(v){ rim.intensity = v; },
    get rim(){ return rim.intensity; },
    moveSun(x, y, z){ sun.position.set(x, y, z); },
    set nightPoint(v){ nightPoint.intensity = v; },
    get nightPoint(){ return nightPoint.intensity; },
    set nightAmbient(v){ nightAmbient.intensity = v; },
    get nightAmbient(){ return nightAmbient.intensity; },
    set envTex(t){ scene.environment = t; },
    get envTex(){ return scene.environment === dayEnvTex ? 'day' : scene.environment === nightEnvTex ? 'night' : null; },
    switchEnv(){ scene.environment = scene.environment === dayEnvTex ? nightEnvTex : dayEnvTex; },
    setContrast(amount){
      const base = night ? .95 : 1.0;
      renderer.toneMappingExposure = Math.max(.3, Math.min(1.6, base + amount * .12));
      hemi.intensity = Math.max(.5, Math.min(2.5, (night ? 1.35 : 1.5) - amount * .15));
    },
    dump(){
      return {
        exposure: renderer.toneMappingExposure,
        hemi: hemi.intensity,
        sun: sun.intensity,
        fill: fill.intensity,
        rim: rim.intensity,
        sunPos: [sun.position.x, sun.position.y, sun.position.z],
        nightPoint: nightPoint.intensity,
        nightAmbient: nightAmbient.intensity,
        envTex: this.envTex,
        night
      };
    }
  };

  function setNight(value){
    night = !!value;
    nightFX.visible = night;
    if(night){
      // 保留深蓝夜色，同时用暖色主光与充足补光让教材封面清晰可读。
      renderer.toneMappingExposure = .95;
      scene.environment = nightEnvTex;
      nightAmbient.intensity = .72;
      nightPoint.intensity = 6.4;
      topSpot.intensity = 7.0;
      bookSpot.intensity = 6.5;
      rimSpot.intensity = 4.2;
      sun.intensity = .7; sun.castShadow = false;
      fill.intensity = .7; rim.intensity = .85;
      hemi.color.setHex(0xc8dcff);
      hemi.groundColor.setHex(0x3b5270);
      hemi.intensity = 1.35;
      star.material.emissive.setHex(0xffd860);
      star.material.emissiveIntensity = 3.0;
    } else {
      // —— 白天：三点布光全功率 + studio PMREM 环境 ——
      renderer.toneMappingExposure = 1.0;
      scene.environment = dayEnvTex;
      nightAmbient.intensity = 0;
      nightPoint.intensity = 0;
      sun.color.setHex(0xffe3b0);
      sun.intensity = 3.5; sun.castShadow = true;
      fill.intensity = 1.8; rim.intensity = 1.5;
      hemi.color.setHex(0xfff4dc);
      hemi.groundColor.setHex(0xf0ead0);
      hemi.intensity = 1.5;
      star.material.emissive.setHex(0xffaa33);
      star.material.emissiveIntensity = .6;
    }
    canvas.parentElement.classList.toggle('christmas-night', night);
    return night;
  }

  // —— 返回 API ——
  return {
    update, react, decorate, spin, lightLayer, resetLights, setNight,
    tour(){
      gsap.killTweensOf(tourState);
      const full=5.7*treeHeight;
      tourState.active=true;tourState.y=1.2;tourState.zoom=1.65;
      gsap.timeline({onComplete:()=>{tourState.active=false;}})
       .to(tourState,{y:full*.48,duration:2,ease:'sine.inOut'})
       .to(tourState,{y:full*.9,duration:2,ease:'sine.inOut'})
       .to(tourState,{y:Math.max(2.35,full*.5),zoom:Math.min(1,10/full),duration:2.2,ease:'power2.inOut'});
    },
    setHeight(value){ heightMultiplier = Math.max(.65, Math.min(2.4, Number(value) || 1)); update(selected); },
    isNight: () => night,
    setSpin(v){ spinRate = v; },
    getInfo: () => ({
      books: selected.length,
      displayBooks: booksGroup.children.length,
      artHeight: 5.7 * treeHeight,
      tilts: booksGroup.children.map(g => g.userData.tiltDegrees),
      activity, action: activeAction, night
    }),
    toggle(){ return setNight(!night); },
    stage(v){ stage = v; },
    capture(w=1440, h=1800){
      const old = renderer.getSize(new T.Vector2()), pr = renderer.getPixelRatio();
      const previousBackground=scene.background;
      // An opaque daytime plate avoids dark alpha fringes in Canvas/WebCodecs.
      if(!night) scene.background=new T.Color('#f6f5e5');
      renderer.setPixelRatio(1);
      renderer.setSize(w, h, false);
      const l = camera.left, r = camera.right, top = camera.top, bottom = camera.bottom, zoom=camera.zoom;
      camera.zoom=1;
      camera.lookAt(0, Math.max(2.35, 5.7 * treeHeight * .5) + stage * .015, 0);
      camera.updateMatrixWorld(true);
      // Fit the complete circular plinth and tall canopy before rendering.
      // Cropping the canvas afterwards cannot recover geometry outside the camera.
      tree.updateMatrixWorld(true);
      let minX=Infinity,maxX=-Infinity,minY=Infinity,maxY=-Infinity;
      const include=point=>{
        point.applyMatrix4(camera.matrixWorldInverse);
        minX=Math.min(minX,point.x);maxX=Math.max(maxX,point.x);
        minY=Math.min(minY,point.y);maxY=Math.max(maxY,point.y);
      };
      // A rotation-invariant envelope keeps the export camera locked across frames.
      // Sampling the taper (rather than each rotating book) preserves a tight fit.
      const sx=.84+treeHeight*.16;
      for(let layer=0;layer<=12;layer++){
        const f=layer/12;
        const y=(.1+f*5.65)*treeHeight;
        const radius=(3.45*(1-f)+.6)*sx;
        for(let i=0;i<64;i++)include(new T.Vector3(Math.cos(i*Math.PI/32)*radius,y,Math.sin(i*Math.PI/32)*radius));
      }
      for(let i=0;i<64;i++)for(const y of [-.5,.05])
        include(new T.Vector3(Math.cos(i*Math.PI/32)*4.9,y,Math.sin(i*Math.PI/32)*4.9));
      const centerX=(minX+maxX)/2,centerY=(minY+maxY)/2;
      const half=Math.max((maxY-minY)/2,(maxX-minX)/2/(w/h))*1.025;
      camera.left=centerX-half*w/h;camera.right=centerX+half*w/h;
      camera.top=centerY+half;camera.bottom=centerY-half;
      camera.updateProjectionMatrix();
      booksGroup.rotation.y = tree.rotation.y;
    renderer.render(scene, camera);
      const c = document.createElement('canvas');
      c.width = w; c.height = h;
      c.getContext('2d').drawImage(canvas, 0, 0);
      scene.background=previousBackground;
      renderer.setPixelRatio(pr);
      renderer.setSize(old.x, old.y, false);
      camera.left = l; camera.right = r; camera.top = top; camera.bottom = bottom;camera.zoom=zoom;
      camera.updateProjectionMatrix();
      return c;
    }
  };
}
