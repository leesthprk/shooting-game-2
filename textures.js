// 程序化低解析度像素感貼圖 (Cry of Fear / GoldSrc 風格)
function createPixelTexture(drawFn, size = 64) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  drawFn(ctx, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function buildGameTextures() {
  const wallTile = createPixelTexture((ctx, s) => {
    ctx.fillStyle = '#3b4228';
    ctx.fillRect(0, 0, s, s);
    for (let y = 0; y < s; y += 2) {
      for (let x = 0; x < s; x += 2) {
        const grout = (x % 16 === 0 || y % 16 === 0);
        if (grout) {
          ctx.fillStyle = '#181c10';
        } else {
          const n = Math.floor(Math.random() * 18) - (y > 40 ? 16 : 0);
          ctx.fillStyle = `rgb(${62 + n}, ${68 + n}, ${38 + Math.floor(n * 0.5)})`;
        }
        ctx.fillRect(x, y, 2, 2);
      }
    }
  });

  const wallRust = createPixelTexture((ctx, s) => {
    ctx.fillStyle = '#36331e';
    ctx.fillRect(0, 0, s, s);
    for (let y = 0; y < s; y += 2) {
      for (let x = 0; x < s; x += 2) {
        if (x === 0 || x >= s - 2 || y === 0 || y >= s - 2 || x === 32) {
          ctx.fillStyle = '#14160c';
        } else if (Math.random() > 0.72) {
          ctx.fillStyle = '#5a3a1e';
        } else {
          ctx.fillStyle = '#3c4026';
        }
        ctx.fillRect(x, y, 2, 2);
      }
    }
  });

  const wallBlood = createPixelTexture((ctx, s) => {
    ctx.fillStyle = '#3b4228';
    ctx.fillRect(0, 0, s, s);
    for (let y = 0; y < s; y += 2) {
      for (let x = 0; x < s; x += 2) {
        const grout = (x % 16 === 0 || y % 16 === 0);
        ctx.fillStyle = grout ? '#181c10' : '#40472b';
        ctx.fillRect(x, y, 2, 2);
      }
    }
    ctx.fillStyle = '#541712';
    ctx.fillRect(18, 12, 18, 22);
    ctx.fillRect(22, 34, 4, 20);
    ctx.fillRect(30, 28, 6, 24);
    ctx.fillStyle = '#2d0b09';
    ctx.fillRect(20, 16, 12, 12);
  });

  const floorTex = createPixelTexture((ctx, s) => {
    ctx.fillStyle = '#242916';
    ctx.fillRect(0, 0, s, s);
    for (let y = 0; y < s; y += 2) {
      for (let x = 0; x < s; x += 2) {
        const n = Math.floor(Math.random() * 14);
        ctx.fillStyle = `rgb(${30 + n}, ${35 + n}, ${18 + Math.floor(n * 0.6)})`;
        ctx.fillRect(x, y, 2, 2);
      }
    }
    ctx.strokeStyle = '#15180c';
    ctx.lineWidth = 2;
    ctx.strokeRect(0, 0, s, s);
  });

  return { wallTile, wallRust, wallBlood, floorTex };
}
