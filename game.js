(() => {
  const container = document.getElementById('canvas-container');
  const ecgCanvas = document.getElementById('ecg-canvas');
  const ecgCtx = ecgCanvas.getContext('2d');
  const hpVal = document.getElementById('hp-val');
  const ammoVal = document.getElementById('ammo-val');
  const killsVal = document.getElementById('kills-val');
  const totalKillsVal = document.getElementById('total-kills-val');
  const radioEl = document.getElementById('radio-indicator');
  const statusEl = document.getElementById('status-msg');
  const damageFlash = document.getElementById('damage-flash');
  const overlay = document.getElementById('overlay');
  const overlayTitle = document.getElementById('overlay-title');
  const overlayDesc = document.getElementById('overlay-desc');
  const startBtn = document.getElementById('start-btn');

  totalKillsVal.textContent = INITIAL_ENEMIES.length;
  const audio = new HorrorAudio();

  // Three.js Scene
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0b0e06);
  scene.fog = new THREE.FogExp2(0x161b0c, 0.082);

  const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 100);
  camera.rotation.order = 'YXZ';
  scene.add(camera);

  const renderer = new THREE.WebGLRenderer({ antialias: false });
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(1, window.devicePixelRatio * 0.65)); // 復古像素感
  container.appendChild(renderer.domElement);

  const textures = buildGameTextures();

  // 燈光系統
  const ambient = new THREE.AmbientLight(0x3a4224, 0.55);
  scene.add(ambient);

  const flashlight = new THREE.SpotLight(0xdce6a8, 2.2, 26, Math.PI / 5.2, 0.55, 1.4);
  flashlight.position.set(0, -0.1, 0);
  flashlight.target.position.set(0, -0.1, -6);
  camera.add(flashlight);
  camera.add(flashlight.target);

  const muzzleLight = new THREE.PointLight(0xffdd88, 0, 12);
  muzzleLight.position.set(0.2, -0.1, -0.9);
  camera.add(muzzleLight);

  // 地板與天花板
  const floorGeo = new THREE.PlaneGeometry(MAP_SIZE * TILE_SIZE, MAP_SIZE * TILE_SIZE);
  textures.floorTex.repeat.set(MAP_SIZE, MAP_SIZE);
  const floorMat = new THREE.MeshStandardMaterial({ map: textures.floorTex, roughness: 0.95 });
  const floor = new THREE.Mesh(floorGeo, floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.position.set((MAP_SIZE * TILE_SIZE) / 2, 0, (MAP_SIZE * TILE_SIZE) / 2);
  scene.add(floor);

  const ceilMat = new THREE.MeshStandardMaterial({ color: 0x181c0f, roughness: 1.0 });
  const ceil = new THREE.Mesh(floorGeo, ceilMat);
  ceil.rotation.x = Math.PI / 2;
  ceil.position.set((MAP_SIZE * TILE_SIZE) / 2, 3.6, (MAP_SIZE * TILE_SIZE) / 2);
  scene.add(ceil);

  // 建立牆壁
  const wallGeo = new THREE.BoxGeometry(TILE_SIZE, 3.6, TILE_SIZE);
  const matMap = {
    1: new THREE.MeshStandardMaterial({ map: textures.wallTile, roughness: 0.9 }),
    2: new THREE.MeshStandardMaterial({ map: textures.wallRust, roughness: 0.8 }),
    3: new THREE.MeshStandardMaterial({ map: textures.wallBlood, roughness: 0.9 })
  };

  for (let z = 0; z < MAP_SIZE; z++) {
    for (let x = 0; x < MAP_SIZE; x++) {
      const t = WORLD_MAP[z][x];
      if (t > 0) {
        const wall = new THREE.Mesh(wallGeo, matMap[t] || matMap[1]);
        wall.position.set(x * TILE_SIZE + TILE_SIZE / 2, 1.8, z * TILE_SIZE + TILE_SIZE / 2);
        scene.add(wall);
      }
    }
  }

  // 第一人稱 3D 手槍模型
  const gunGroup = new THREE.Group();
  const gunBody = new THREE.Mesh(
    new THREE.BoxGeometry(0.11, 0.14, 0.42),
    new THREE.MeshStandardMaterial({ color: 0x262b1c, metalness: 0.5, roughness: 0.5 })
  );
  const gunSlide = new THREE.Mesh(
    new THREE.BoxGeometry(0.095, 0.07, 0.38),
    new THREE.MeshStandardMaterial({ color: 0x3b422a, metalness: 0.6, roughness: 0.4 })
  );
  gunSlide.position.set(0, 0.07, -0.02);
  const muzzleMesh = new THREE.Mesh(
    new THREE.SphereGeometry(0.08, 6, 6),
    new THREE.MeshBasicMaterial({ color: 0xffee88 })
  );
  muzzleMesh.position.set(0, 0.05, -0.32);
  muzzleMesh.visible = false;
  gunGroup.add(gunBody, gunSlide, muzzleMesh);
  gunGroup.position.set(0.28, -0.26, -0.52);
  camera.add(gunGroup);

  // 建立低多邊形 3D 殭屍
  function createZombieMesh() {
    const g = new THREE.Group();
    const skinMat = new THREE.MeshStandardMaterial({ color: 0x6f7a4d, roughness: 0.9 });
    const bodyMat = new THREE.MeshStandardMaterial({ color: 0x3f4729, roughness: 0.95 });
    const bloodMat = new THREE.MeshBasicMaterial({ color: 0x5c1410 });
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0xd4e27a });

    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.75, 1.0, 0.4), bodyMat);
    torso.position.y = 1.25;
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.45, 0.42), skinMat);
    head.position.y = 2.0;
    const stain = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.35, 0.42), bloodMat);
    stain.position.set(0, 1.35, 0.01);

    const eyeL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.05, 0.05), eyeMat);
    eyeL.position.set(-0.1, 2.05, 0.21);
    const eyeR = eyeL.clone();
    eyeR.position.x = 0.1;

    const legL = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.75, 0.25), bodyMat);
    legL.position.set(-0.18, 0.38, 0);
    const legR = legL.clone();
    legR.position.x = 0.18;

    const armL = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.7, 0.2), skinMat);
    armL.position.set(-0.48, 1.35, 0.2);
    armL.rotation.x = -Math.PI / 3;
    const armR = armL.clone();
    armR.position.x = 0.48;

    g.add(torso, head, stain, eyeL, eyeR, legL, legR, armL, armR);
    return { group: g, mats: [skinMat, bodyMat] };
  }

  let enemies = [];
  let gameRunning = false;
  let lastTime = 0;
  let ecgPhase = 0;
  let bobTimer = 0;
  let recoil = 0;
  let muzzleTimer = 0;
  let flashlightOn = true;

  const player = {
    hp: 100,
    ammo: 12,
    reserve: 36,
    kills: 0,
    reloadTimer: 0,
    yaw: -Math.PI / 2,
    pitch: 0
  };

  const keys = {};

  function updateHUD() {
    hpVal.textContent = Math.max(0, Math.ceil(player.hp));
    ammoVal.textContent = `${player.ammo} / ${player.reserve}`;
    killsVal.textContent = player.kills;
  }

  function resetGame() {
    player.hp = 100;
    player.ammo = 12;
    player.reserve = 36;
    player.kills = 0;
    player.reloadTimer = 0;
    player.yaw = -Math.PI / 2;
    player.pitch = 0;
    flashlightOn = true;
    flashlight.visible = true;

    camera.position.set(1.5 * TILE_SIZE, 1.75, 1.5 * TILE_SIZE);
    camera.rotation.set(player.pitch, player.yaw, 0);

    for (const e of enemies) scene.remove(e.mesh.group);
    enemies = INITIAL_ENEMIES.map(d => {
      const m = createZombieMesh();
      m.group.position.set(d.x * TILE_SIZE, 0, d.z * TILE_SIZE);
      scene.add(m.group);
      return { hp: d.hp, speed: d.speed, mesh: m, hurtTimer: 0, attackCd: 0 };
    });
    updateHUD();
  }

  function isWalkable(wx, wz) {
    const mx = Math.floor(wx / TILE_SIZE);
    const mz = Math.floor(wz / TILE_SIZE);
    if (mx < 0 || mz < 0 || mx >= MAP_SIZE || mz >= MAP_SIZE) return false;
    return WORLD_MAP[mz][mx] === 0;
  }

  const raycaster = new THREE.Raycaster();
  function shoot() {
    if (!gameRunning || player.reloadTimer > 0) return;
    if (player.ammo <= 0) {
      statusEl.textContent = 'PRESS [R] TO RELOAD';
      return;
    }

    player.ammo--;
    recoil = 0.14;
    muzzleTimer = 0.06;
    muzzleMesh.visible = true;
    muzzleLight.intensity = 4.0;
    audio.playGunshot();
    updateHUD();

    raycaster.setFromCamera(new THREE.Vector2(0, 0), camera);
    const aliveMeshes = enemies.filter(e => e.hp > 0).map(e => e.mesh.group);
    const hits = raycaster.intersectObjects(aliveMeshes, true);

    if (hits.length > 0 && hits[0].distance < 24) {
      let obj = hits[0].object;
      while (obj.parent && obj.parent !== scene) obj = obj.parent;
      const target = enemies.find(e => e.mesh.group === obj && e.hp > 0);
      if (target) {
        target.hp--;
        target.hurtTimer = 0.15;
        target.mesh.mats.forEach(m => m.emissive.setHex(0x661111));
        audio.playZombieHit();
        if (target.hp <= 0) {
          scene.remove(target.mesh.group);
          player.kills++;
          player.reserve += 6;
          statusEl.textContent = 'TARGET DOWN (+6 AMMO)';
          updateHUD();
          if (player.kills >= enemies.length) endGame(true);
        }
      }
    }
  }

  function reload() {
    if (!gameRunning || player.reloadTimer > 0 || player.ammo >= 12 || player.reserve <= 0) return;
    player.reloadTimer = 0.9;
    statusEl.textContent = 'RELOADING...';
    audio.playReload();
  }

  function endGame(win) {
    gameRunning = false;
    document.exitPointerLock?.();
    overlay.classList.remove('hidden');
    if (win) {
      overlayTitle.textContent = '逃出生天';
      overlayDesc.innerHTML = '你清除了診療棟內所有的感染者。<br>收音機恢復了寂靜……暫時的。';
      startBtn.textContent = '再次挑戰';
    } else {
      overlayTitle.textContent = '已失聯';
      overlayDesc.innerHTML = '你的生命徵象已停止。<br>黑暗中的低語吞沒了這條走廊。';
      startBtn.textContent = '重新開始';
    }
  }

  function drawECG(dt) {
    ecgPhase += dt * (player.hp < 40 ? 90 : 50);
    ecgCtx.fillStyle = '#0d1208';
    ecgCtx.fillRect(0, 0, ecgCanvas.width, ecgCanvas.height);
    ecgCtx.strokeStyle = player.hp > 60 ? '#9ab858' : (player.hp > 30 ? '#c8a832' : '#d64535');
    ecgCtx.lineWidth = 2;
    ecgCtx.beginPath();
    for (let x = 0; x < ecgCanvas.width; x++) {
      const p = (x + ecgPhase) % 45;
      let y = 18;
      if (p > 10 && p < 14) y = 18 - (p - 10) * 3;
      else if (p >= 14 && p < 18) y = 6 + (p - 14) * 6;
      else if (p >= 18 && p < 22) y = 30 - (p - 18) * 3;
      if (x === 0) ecgCtx.moveTo(x, y);
      else ecgCtx.lineTo(x, y);
    }
    ecgCtx.stroke();
  }

  function update(dt) {
    if (player.reloadTimer > 0) {
      player.reloadTimer -= dt;
      if (player.reloadTimer <= 0) {
        const load = Math.min(12 - player.ammo, player.reserve);
        player.ammo += load;
        player.reserve -= load;
        statusEl.textContent = 'WEAPON READY';
        updateHUD();
      }
    }

    // 移動
    const speed = (keys['ShiftLeft'] || keys['ShiftRight'] ? 10.5 : 6.8) * dt;
    const forward = new THREE.Vector3(-Math.sin(player.yaw), 0, -Math.cos(player.yaw));
    const right = new THREE.Vector3(Math.cos(player.yaw), 0, -Math.sin(player.yaw));
    const move = new THREE.Vector3();

    if (keys['KeyW'] || keys['ArrowUp']) move.add(forward);
    if (keys['KeyS'] || keys['ArrowDown']) move.sub(forward);
    if (keys['KeyD']) move.add(right);
    if (keys['KeyA']) move.sub(right);

    if (move.lengthSq() > 0) {
      move.normalize().multiplyScalar(speed);
      const nx = camera.position.x + move.x;
      const nz = camera.position.z + move.z;
      if (isWalkable(nx, camera.position.z)) camera.position.x = nx;
      if (isWalkable(camera.position.x, nz)) camera.position.z = nz;
      bobTimer += dt * 10;
    }

    // 手槍晃動與後座力
    recoil = Math.max(0, recoil - dt * 0.9);
    const reloadDip = player.reloadTimer > 0 ? -0.18 : 0;
    gunGroup.position.set(
      0.28 + Math.sin(bobTimer) * 0.014,
      -0.26 + Math.abs(Math.cos(bobTimer)) * 0.012 + reloadDip,
      -0.52 + recoil
    );
    gunGroup.rotation.x = recoil * 2.2;

    if (muzzleTimer > 0) {
      muzzleTimer -= dt;
      if (muzzleTimer <= 0) {
        muzzleMesh.visible = false;
        muzzleLight.intensity = 0;
      }
    }

    // 殭屍 AI 與靜電收音機
    let nearest = 999;
    for (const e of enemies) {
      if (e.hp <= 0) continue;
      if (e.hurtTimer > 0) {
        e.hurtTimer -= dt;
        if (e.hurtTimer <= 0) e.mesh.mats.forEach(m => m.emissive.setHex(0x000000));
      }
      e.attackCd = Math.max(0, e.attackCd - dt);

      const dx = camera.position.x - e.mesh.group.position.x;
      const dz = camera.position.z - e.mesh.group.position.z;
      const dist = Math.hypot(dx, dz);
      if (dist < nearest) nearest = dist;

      e.mesh.group.lookAt(camera.position.x, 0, camera.position.z);

      if (dist < 22 && dist > 1.8) {
        const vx = (dx / dist) * e.speed * dt;
        const vz = (dz / dist) * e.speed * dt;
        if (isWalkable(e.mesh.group.position.x + vx, e.mesh.group.position.z)) e.mesh.group.position.x += vx;
        if (isWalkable(e.mesh.group.position.x, e.mesh.group.position.z + vz)) e.mesh.group.position.z += vz;
      } else if (dist <= 1.8 && e.attackCd <= 0) {
        e.attackCd = 1.05;
        player.hp -= 14;
        audio.playPlayerHurt();
        damageFlash.style.background = 'rgba(140, 20, 15, 0.55)';
        setTimeout(() => damageFlash.style.background = 'rgba(140, 20, 15, 0)', 140);
        updateHUD();
        if (player.hp <= 0) endGame(false);
      }
    }

    // Silent Hill 靜電收音機
    const staticIntensity = nearest < 18 ? Math.max(0, 1 - nearest / 18) : 0;
    audio.setStaticLevel(staticIntensity);
    if (staticIntensity > 0.12) {
      radioEl.textContent = 'INTERFERENCE';
      radioEl.classList.add('active');
    } else {
      radioEl.textContent = 'QUIET';
      radioEl.classList.remove('active');
    }

    // 手電筒微閃爍
    if (flashlightOn) {
      flashlight.intensity = Math.sin(performance.now() * 0.025) > 0.96 ? 1.1 : 2.2;
    }

    drawECG(dt);
  }

  function loop(ts) {
    if (!gameRunning) return;
    const dt = Math.min(0.05, (ts - lastTime) / 1000);
    lastTime = ts;
    update(dt);
    renderer.render(scene, camera);
    requestAnimationFrame(loop);
  }

  startBtn.addEventListener('click', () => {
    audio.init();
    resetGame();
    overlay.classList.add('hidden');
    gameRunning = true;
    lastTime = performance.now();
    renderer.domElement.requestPointerLock?.();
    requestAnimationFrame(loop);
  });

  window.addEventListener('keydown', e => {
    keys[e.code] = true;
    if (e.code === 'Space') shoot();
    if (e.code === 'KeyR') reload();
    if (e.code === 'KeyF') {
      flashlightOn = !flashlightOn;
      flashlight.visible = flashlightOn;
      statusEl.textContent = flashlightOn ? 'FLASHLIGHT ON' : 'FLASHLIGHT OFF';
    }
  });

  window.addEventListener('keyup', e => keys[e.code] = false);

  window.addEventListener('mousedown', () => {
    if (gameRunning) {
      if (document.pointerLockElement !== renderer.domElement) renderer.domElement.requestPointerLock?.();
      shoot();
    }
  });

  window.addEventListener('mousemove', e => {
    if (gameRunning && document.pointerLockElement === renderer.domElement) {
      player.yaw -= e.movementX * 0.0022;
      player.pitch = Math.max(-0.6, Math.min(0.6, player.pitch - e.movementY * 0.002));
      camera.rotation.set(player.pitch, player.yaw, 0);
    }
  });

  window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });
})();
