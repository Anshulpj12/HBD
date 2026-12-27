(function (root) {
  'use strict';

  var DW = root.DiptiWorld = root.DiptiWorld || {};

  function getConst(name, fallback) {
    return (DW.Constants && typeof DW.Constants[name] === 'number') ? DW.Constants[name] : fallback;
  }

  function createSpatialGrid(w, h, cellSize) {
    var cs = Math.max(16, cellSize || getConst('GRID_CELL', 160));
    var width = Math.max(cs, w || getConst('WORLD_W', 3200));
    var height = Math.max(cs, h || getConst('WORLD_H', 2400));
    var cols = Math.ceil(width / cs);
    var rows = Math.ceil(height / cs);
    var buckets = new Array(cols * rows);
    var nextId = 1;
    var queryToken = 1;
    var seenTokens = new Uint32Array(256);

    function ensureCapacity(id) {
      if (id < seenTokens.length) return;
      var newLen = seenTokens.length;
      while (newLen <= id) newLen *= 2;
      var next = new Uint32Array(newLen);
      next.set(seenTokens);
      seenTokens = next;
    }

    function nextToken() {
      queryToken = (queryToken + 1) >>> 0;
      if (queryToken === 0) {
        queryToken = 1;
        seenTokens.fill(0);
      }
      return queryToken;
    }

    function insert(item, x, y, r) {
      var rad = Math.max(0, r || 0);
      var id = nextId++;
      ensureCapacity(id);
      var entry = { id: id, item: item, x: x, y: y, r: rad };

      var minC = Math.max(0, Math.floor((x - rad) / cs));
      var maxC = Math.min(cols - 1, Math.floor((x + rad) / cs));
      var minR = Math.max(0, Math.floor((y - rad) / cs));
      var maxR = Math.min(rows - 1, Math.floor((y + rad) / cs));

      for (var row = minR; row <= maxR; row++) {
        var rowOff = row * cols;
        for (var col = minC; col <= maxC; col++) {
          var idx = rowOff + col;
          var bucket = buckets[idx];
          if (!bucket) {
            bucket = [];
            buckets[idx] = bucket;
          }
          bucket.push(entry);
        }
      }
      return entry;
    }

    function queryRect(minX, minY, maxX, maxY) {
      var minC = Math.max(0, Math.floor(minX / cs));
      var maxC = Math.min(cols - 1, Math.floor(maxX / cs));
      var minR = Math.max(0, Math.floor(minY / cs));
      var maxR = Math.min(rows - 1, Math.floor(maxY / cs));

      var out = [];
      if (minC > maxC || minR > maxR) return out;

      var tok = nextToken();
      for (var row = minR; row <= maxR; row++) {
        var rowOff = row * cols;
        for (var col = minC; col <= maxC; col++) {
          var bucket = buckets[rowOff + col];
          if (!bucket) continue;
          for (var i = 0; i < bucket.length; i++) {
            var entry = bucket[i];
            if (seenTokens[entry.id] === tok) continue;
            seenTokens[entry.id] = tok;
            out.push(entry.item);
          }
        }
      }
      return out;
    }

    function query(x, y, pad) {
      var p = Math.max(0, pad || 0);
      return queryRect(x - p, y - p, x + p, y + p);
    }

    function clear() {
      for (var i = 0; i < buckets.length; i++) {
        buckets[i] = undefined;
      }
      nextId = 1;
      queryToken = 1;
      seenTokens.fill(0);
    }

    return {
      width: width,
      height: height,
      cellSize: cs,
      cols: cols,
      rows: rows,
      insert: insert,
      query: query,
      queryRect: queryRect,
      clear: clear
    };
  }

  function pointToSegmentInfo(px, py, x1, y1, x2, y2) {
    var vx = x2 - x1;
    var vy = y2 - y1;
    var lenSq = vx * vx + vy * vy;
    var t = 0;
    if (lenSq > 1e-8) {
      t = ((px - x1) * vx + (py - y1) * vy) / lenSq;
      if (t < 0) t = 0;
      else if (t > 1) t = 1;
    }
    var nx = x1 + vx * t;
    var ny = y1 + vy * t;
    var dx = px - nx;
    var dy = py - ny;
    return {
      distSq: dx * dx + dy * dy,
      t: t,
      nearestX: nx,
      nearestY: ny
    };
  }

  function pointToSegmentDistSq(px, py, x1, y1, x2, y2) {
    return pointToSegmentInfo(px, py, x1, y1, x2, y2).distSq;
  }

  function obbLocalCoords(px, py, obb) {
    var ang = obb.angle || 0;
    var cos = Math.cos(ang);
    var sin = Math.sin(ang);
    var dx = px - obb.x;
    var dy = py - obb.y;
    return {
      localX: dx * cos + dy * sin,
      localY: -dx * sin + dy * cos,
      cos: cos,
      sin: sin
    };
  }

  function isInsideOBB(px, py, obb) {
    if (!obb) return false;
    var c = obbLocalCoords(px, py, obb);
    return Math.abs(c.localX) <= obb.halfLen && Math.abs(c.localY) <= obb.halfW;
  }

  function ellipseSignedDist(px, py, ell) {
    if (!ell || !ell.rx || !ell.ry) return Infinity;
    var dx = px - ell.x;
    var dy = py - ell.y;
    var len = Math.sqrt(dx * dx + dy * dy);
    if (len < 1e-6) return -Math.min(ell.rx, ell.ry);
    var nx = dx / ell.rx;
    var ny = dy / ell.ry;
    var norm = Math.sqrt(nx * nx + ny * ny);
    // Positive outside ellipse, negative inside ellipse
    return len * (1 - 1 / norm);
  }

  function isInsideEllipse(px, py, ell, pad) {
    if (!ell || !ell.rx || !ell.ry) return false;
    var rx = ell.rx + (pad || 0);
    var ry = ell.ry + (pad || 0);
    if (rx <= 0 || ry <= 0) return false;
    var dx = (px - ell.x) / rx;
    var dy = (py - ell.y) / ry;
    return (dx * dx + dy * dy) <= 1;
  }

  function getRiverInfo(world, x, y) {
    var samples = world && world.riverSamples;
    if (!samples || samples.length < 2) {
      return {
        dist: Infinity,
        nearestX: x,
        nearestY: y,
        t: 0,
        halfWidth: 56,
        segIndex: -1
      };
    }

    var bestDistSq = Infinity;
    var bestX = samples[0].x;
    var bestY = samples[0].y;
    var bestT = samples[0].t || 0;
    var bestHW = samples[0].halfWidth || 56;
    var bestSeg = 0;

    for (var i = 0; i < samples.length - 1; i++) {
      var a = samples[i];
      var b = samples[i + 1];
      var info = pointToSegmentInfo(x, y, a.x, a.y, b.x, b.y);
      if (info.distSq < bestDistSq) {
        bestDistSq = info.distSq;
        bestX = info.nearestX;
        bestY = info.nearestY;
        var ta = (typeof a.t === 'number') ? a.t : (i / (samples.length - 1));
        var tb = (typeof b.t === 'number') ? b.t : ((i + 1) / (samples.length - 1));
        bestT = ta + (tb - ta) * info.t;
        var hwa = a.halfWidth || 56;
        var hwb = b.halfWidth || 56;
        bestHW = hwa + (hwb - hwa) * info.t;
        bestSeg = i;
      }
    }

    return {
      dist: Math.sqrt(bestDistSq),
      nearestX: bestX,
      nearestY: bestY,
      t: bestT,
      halfWidth: bestHW,
      segIndex: bestSeg
    };
  }

  function queryWater(world, x, y, r) {
    var rad = Math.max(0, r || 0);
    var river = getRiverInfo(world, x, y);
    var riverEdgeDist = river.dist - river.halfWidth;
    var pondEdgeDist = world && world.pond ? ellipseSignedDist(x, y, world.pond) : Infinity;
    var nearestWaterDist = Math.min(riverEdgeDist, pondEdgeDist);

    var inRiver = river.dist < river.halfWidth;
    var inPond = world && world.pond ? isInsideEllipse(x, y, world.pond, 0) : false;
    var rawInWater = inRiver || inPond;

    var onBridge = false;
    var bridge = null;
    if (world && world.bridges) {
      for (var i = 0; i < world.bridges.length; i++) {
        var b = world.bridges[i];
        if (isInsideOBB(x, y, b)) {
          onBridge = true;
          bridge = b;
          break;
        }
      }
    }

    var onStone = false;
    var stone = null;
    var bestStoneDist = Infinity;
    if (world && world.steppingStones) {
      for (var j = 0; j < world.steppingStones.length; j++) {
        var st = world.steppingStones[j];
        var dx = x - st.x;
        var dy = y - st.y;
        var d = Math.sqrt(dx * dx + dy * dy);
        var allow = (st.r || 36) + rad * 0.25;
        if (d <= allow && d < bestStoneDist) {
          onStone = true;
          stone = st;
          bestStoneDist = d;
        }
      }
    }

    var onIslet = world && world.islet ? isInsideEllipse(x, y, world.islet, 0) : false;
    var exempt = onBridge || onStone || onIslet;

    return {
      inWater: rawInWater && !exempt,
      onBridge: onBridge,
      bridge: bridge,
      onStone: onStone,
      stone: stone,
      onIslet: onIslet,
      nearestWaterDist: nearestWaterDist,
      riverDist: river.dist,
      rawInWater: rawInWater
    };
  }

  function pushOutColliders(world, x, y, r, skipSet) {
    var hit = false;
    var cx = x;
    var cy = y;
    var candidates = world.grid ? world.grid.query(cx, cy, r + 80) : (world.colliders || []);

    for (var pass = 0; pass < 2; pass++) {
      for (var i = 0; i < candidates.length; i++) {
        var c = candidates[i];
        if (!c || c.solid === false) continue;
        if (skipSet && skipSet[c.id]) continue;
        var cr = c.r || 0;
        if (cr <= 0) continue;
        var dx = cx - c.x;
        var dy = cy - c.y;
        var minDist = r + cr;
        var dSq = dx * dx + dy * dy;
        if (dSq < minDist * minDist) {
          hit = true;
          var d = Math.sqrt(dSq);
          if (d < 1e-5) {
            cx += minDist;
          } else {
            var push = (minDist - d);
            cx += (dx / d) * push;
            cy += (dy / d) * push;
          }
        }
      }
    }

    return { x: cx, y: cy, hit: hit };
  }

  function clampSoftBounds(world, x, y, margin) {
    var w = (world && world.width) || getConst('WORLD_W', 3200);
    var h = (world && world.height) || getConst('WORLD_H', 2400);
    var minX = margin;
    var maxX = w - margin;
    var minY = margin;
    var maxY = h - margin;
    var hit = false;
    var cx = x;
    var cy = y;
    if (cx < minX) { cx = minX; hit = true; }
    else if (cx > maxX) { cx = maxX; hit = true; }
    if (cy < minY) { cy = minY; hit = true; }
    else if (cy > maxY) { cy = maxY; hit = true; }
    return { x: cx, y: cy, hit: hit };
  }

  function clampToBridgeRailing(world, cx, cy, bridge, r) {
    var local = obbLocalCoords(cx, cy, bridge);
    var railLimit = Math.max(8, bridge.halfW - Math.max(6, r * 0.45));
    var river = getRiverInfo(world, cx, cy);
    var overRiver = river.dist < river.halfWidth + 4;
    // Only engage guard rails while along the span over water
    if (overRiver && Math.abs(local.localX) <= bridge.halfLen + 4 && Math.abs(local.localY) > railLimit) {
      var clampedY = local.localY > 0 ? railLimit : -railLimit;
      var nx = bridge.x + local.localX * local.cos - clampedY * local.sin;
      var ny = bridge.y + local.localX * local.sin + clampedY * local.cos;
      return { x: nx, y: ny, clamped: true };
    }
    return { x: cx, y: cy, clamped: false };
  }

  function tryWaterSlide(world, prevX, prevY, nx, ny, r, prevWater) {
    // 1) Bridge railing guard if walking on a bridge
    if (prevWater.onBridge && prevWater.bridge) {
      var br = clampToBridgeRailing(world, nx, ny, prevWater.bridge, r);
      if (br.clamped && !queryWater(world, br.x, br.y, r).inWater) {
        return { x: br.x, y: br.y, hit: true };
      }
    }

    // 2) Try X-only then Y-only slide
    var candX = queryWater(world, nx, prevY, r);
    if (!candX.inWater) {
      return { x: nx, y: prevY, hit: true };
    }
    var candY = queryWater(world, prevX, ny, r);
    if (!candY.inWater) {
      return { x: prevX, y: ny, hit: true };
    }

    // 3) Tangent slide along river channel or pond shoreline
    var moveDx = nx - prevX;
    var moveDy = ny - prevY;
    var river = getRiverInfo(world, prevX, prevY);
    var pondDist = world && world.pond ? ellipseSignedDist(prevX, prevY, world.pond) : Infinity;

    var normalX = 0;
    var normalY = 0;
    if (pondDist < river.dist - river.halfWidth && world && world.pond) {
      normalX = (prevX - world.pond.x) / (world.pond.rx * world.pond.rx);
      normalY = (prevY - world.pond.y) / (world.pond.ry * world.pond.ry);
    } else if (river.segIndex >= 0) {
      normalX = prevX - river.nearestX;
      normalY = prevY - river.nearestY;
    }

    var nLen = Math.sqrt(normalX * normalX + normalY * normalY);
    if (nLen > 1e-5) {
      normalX /= nLen;
      normalY /= nLen;
      var dot = moveDx * normalX + moveDy * normalY;
      if (dot < 0) {
        var slideX = prevX + (moveDx - normalX * dot);
        var slideY = prevY + (moveDy - normalY * dot);
        if (!queryWater(world, slideX, slideY, r).inWater) {
          return { x: slideX, y: slideY, hit: true };
        }
      }
    }

    // 4) Gentle fallback along stepping stones toward neighboring stone or islet
    if (prevWater.onStone && world.steppingStones && world.steppingStones.length > 0) {
      var mLen = Math.sqrt(moveDx * moveDx + moveDy * moveDy);
      if (mLen > 1e-5) {
        var mdx = moveDx / mLen;
        var mdy = moveDy / mLen;
        var bestTx = 0;
        var bestTy = 0;
        var bestDot = 0.25;

        for (var i = 0; i < world.steppingStones.length; i++) {
          var st = world.steppingStones[i];
          var vx = st.x - prevX;
          var vy = st.y - prevY;
          var vd = Math.sqrt(vx * vx + vy * vy);
          if (vd > 4 && vd < 72) {
            var dval = (vx / vd) * mdx + (vy / vd) * mdy;
            if (dval > bestDot) {
              bestDot = dval;
              bestTx = vx / vd;
              bestTy = vy / vd;
            }
          }
        }
        if (world.islet) {
          var ix = world.islet.x - prevX;
          var iy = world.islet.y - prevY;
          var id = Math.sqrt(ix * ix + iy * iy);
          if (id > 8 && id < 170) {
            var idot = (ix / id) * mdx + (iy / id) * mdy;
            if (idot > bestDot) {
              bestDot = idot;
              bestTx = ix / id;
              bestTy = iy / id;
            }
          }
        }

        if (bestDot > 0.25) {
          var gx = prevX + bestTx * mLen * 0.85;
          var gy = prevY + bestTy * mLen * 0.85;
          if (!queryWater(world, gx, gy, r).inWater) {
            return { x: gx, y: gy, hit: true };
          }
        }
      }
    }

    return { x: prevX, y: prevY, hit: true };
  }

  function resolveMove(world, x, y, dx, dy, r) {
    var rad = (typeof r === 'number' && r > 0) ? r : getConst('PLAYER_R', 16);
    var margin = 56;
    var totalDx = dx || 0;
    var totalDy = dy || 0;
    var moveLen = Math.sqrt(totalDx * totalDx + totalDy * totalDy);
    var maxStep = Math.max(6, rad * 0.45);
    var steps = Math.max(1, Math.ceil(moveLen / maxStep));
    var sdx = totalDx / steps;
    var sdy = totalDy / steps;

    var cx = x;
    var cy = y;
    var collided = false;

    for (var s = 0; s < steps; s++) {
      var prevX = cx;
      var prevY = cy;
      var prevWater = queryWater(world, prevX, prevY, rad);

      var nx = cx + sdx;
      var ny = cy + sdy;

      var b1 = clampSoftBounds(world, nx, ny, margin);
      nx = b1.x; ny = b1.y;
      if (b1.hit) collided = true;

      var col1 = pushOutColliders(world, nx, ny, rad);
      nx = col1.x; ny = col1.y;
      if (col1.hit) collided = true;

      // Keep bridge-walkers gliding smoothly along railings
      if (prevWater.onBridge && prevWater.bridge) {
        var br = clampToBridgeRailing(world, nx, ny, prevWater.bridge, rad);
        if (br.clamped) {
          nx = br.x;
          ny = br.y;
          collided = true;
        }
      }

      var waterCheck = queryWater(world, nx, ny, rad);
      if (waterCheck.inWater) {
        var slid = tryWaterSlide(world, prevX, prevY, nx, ny, rad, prevWater);
        nx = slid.x;
        ny = slid.y;
        collided = true;

        var col2 = pushOutColliders(world, nx, ny, rad);
        nx = col2.x; ny = col2.y;
        // Safety verify collider pushout did not push into water
        if (queryWater(world, nx, ny, rad).inWater) {
          nx = prevX;
          ny = prevY;
        }
      }

      var b2 = clampSoftBounds(world, nx, ny, margin);
      cx = b2.x;
      cy = b2.y;
      if (b2.hit) collided = true;
    }

    var finalWater = queryWater(world, cx, cy, rad);
    return {
      x: cx,
      y: cy,
      collided: collided,
      water: finalWater
    };
  }

  function isCellWalkable(world, cx, cy, clearR, margin) {
    var w = world.width || getConst('WORLD_W', 3200);
    var h = world.height || getConst('WORLD_H', 2400);
    if (cx < margin || cx > w - margin || cy < margin || cy > h - margin) {
      return false;
    }
    if (queryWater(world, cx, cy, 0).inWater) {
      return false;
    }
    var candidates = world.grid ? world.grid.query(cx, cy, clearR + 50) : (world.colliders || []);
    for (var i = 0; i < candidates.length; i++) {
      var col = candidates[i];
      if (!col || col.solid === false) continue;
      var cr = col.r || 0;
      if (cr <= 0) continue;
      var dx = cx - col.x;
      var dy = cy - col.y;
      var minD = cr + clearR;
      if (dx * dx + dy * dy < minD * minD) {
        return false;
      }
    }
    return true;
  }

  function verifyReachability(world, startX, startY) {
    var cs = getConst('NAV_CELL', 40);
    var width = world.width || getConst('WORLD_W', 3200);
    var height = world.height || getConst('WORLD_H', 2400);
    var cols = Math.ceil(width / cs);
    var rows = Math.ceil(height / cs);
    var total = cols * rows;
    var margin = 56;
    var clearR = 12;

    var walkable = new Uint8Array(total);
    for (var r = 0; r < rows; r++) {
      var cy = (r + 0.5) * cs;
      var rOff = r * cols;
      for (var c = 0; c < cols; c++) {
        var cx = (c + 0.5) * cs;
        walkable[rOff + c] = isCellWalkable(world, cx, cy, clearR, margin) ? 1 : 0;
      }
    }

    var sx = (typeof startX === 'number') ? startX : 1600;
    var sy = (typeof startY === 'number') ? startY : 1315;
    var startCol = Math.max(0, Math.min(cols - 1, Math.floor(sx / cs)));
    var startRow = Math.max(0, Math.min(rows - 1, Math.floor(sy / cs)));

    // If exact start cell happens to be clipped, search immediate neighbor ring
    if (!walkable[startRow * cols + startCol]) {
      var found = false;
      for (var rad = 1; rad <= 2 && !found; rad++) {
        for (var dr = -rad; dr <= rad && !found; dr++) {
          for (var dc = -rad; dc <= rad && !found; dc++) {
            var nc = startCol + dc;
            var nr = startRow + dr;
            if (nc >= 0 && nc < cols && nr >= 0 && nr < rows && walkable[nr * cols + nc]) {
              startCol = nc;
              startRow = nr;
              found = true;
            }
          }
        }
      }
    }

    var visited = new Uint8Array(total);
    var queue = new Int32Array(total);
    var head = 0;
    var tail = 0;
    var visitedCount = 0;

    var startIdx = startRow * cols + startCol;
    if (walkable[startIdx]) {
      visited[startIdx] = 1;
      queue[tail++] = startIdx;
      visitedCount++;
    }

    var dirs = [
      [1, 0], [-1, 0], [0, 1], [0, -1],
      [1, 1], [1, -1], [-1, 1], [-1, -1]
    ];

    while (head < tail) {
      var idx = queue[head++];
      var col = idx % cols;
      var row = (idx - col) / cols;

      for (var d = 0; d < 8; d++) {
        var dc2 = dirs[d][0];
        var dr2 = dirs[d][1];
        var nc2 = col + dc2;
        var nr2 = row + dr2;
        if (nc2 < 0 || nc2 >= cols || nr2 < 0 || nr2 >= rows) continue;
        var nIdx = nr2 * cols + nc2;
        if (visited[nIdx] || !walkable[nIdx]) continue;

        // Prevent diagonal corner cutting through solid walls / narrow water gaps
        if (dc2 !== 0 && dr2 !== 0) {
          if (!walkable[row * cols + nc2] || !walkable[nr2 * cols + col]) {
            continue;
          }
        }

        visited[nIdx] = 1;
        queue[tail++] = nIdx;
        visitedCount++;
      }
    }

    function isTargetReachable(tx, ty, maxDist) {
      var span = Math.ceil(maxDist / cs) + 1;
      var tc = Math.floor(tx / cs);
      var tr = Math.floor(ty / cs);
      var maxDistSq = maxDist * maxDist;
      for (var rr = Math.max(0, tr - span); rr <= Math.min(rows - 1, tr + span); rr++) {
        var wcy = (rr + 0.5) * cs;
        var dy = wcy - ty;
        var rOff2 = rr * cols;
        for (var cc = Math.max(0, tc - span); cc <= Math.min(cols - 1, tc + span); cc++) {
          if (!visited[rOff2 + cc]) continue;
          var wcx = (cc + 0.5) * cs;
          var dx = wcx - tx;
          if (dx * dx + dy * dy <= maxDistSq) return true;
        }
      }
      return false;
    }

    var unreachable = [];
    var i, item, tx, ty;

    if (world.secrets) {
      for (i = 0; i < world.secrets.length; i++) {
        item = world.secrets[i];
        tx = (typeof item.interactX === 'number') ? item.interactX : item.x;
        ty = (typeof item.interactY === 'number') ? item.interactY : item.y;
        // Tight check ensures player can genuinely step inside the secret ring (e.g. inside Rose Bower!)
        var secretRadius = item.id === 'rose-bower' ? 54 : 62;
        if (!isTargetReachable(tx, ty, secretRadius)) {
          unreachable.push({ type: 'secret', id: item.id, x: tx, y: ty });
        }
      }
    }

    if (world.bunnies) {
      for (i = 0; i < world.bunnies.length; i++) {
        item = world.bunnies[i];
        tx = item.x;
        ty = item.y;
        if (!isTargetReachable(tx, ty, 60)) {
          unreachable.push({ type: 'bunny', id: item.id || ('bunny-' + i), x: tx, y: ty });
        }
      }
    }

    if (world.landmarks) {
      for (i = 0; i < world.landmarks.length; i++) {
        item = world.landmarks[i];
        tx = (typeof item.interactX === 'number') ? item.interactX : item.x;
        ty = (typeof item.interactY === 'number') ? item.interactY : item.y;
        var lmRad = item.id === 'cake-pavilion' ? 76 : 74;
        if (!isTargetReachable(tx, ty, lmRad)) {
          unreachable.push({ type: 'landmark', id: item.id, x: tx, y: ty });
        }
      }
    }

    if (world.biomes) {
      for (i = 0; i < world.biomes.length; i++) {
        item = world.biomes[i];
        tx = (typeof item.x === 'number') ? item.x : item.cx;
        ty = (typeof item.y === 'number') ? item.y : item.cy;
        if (typeof tx !== 'number' || typeof ty !== 'number') continue;
        if (!isTargetReachable(tx, ty, 140)) {
          unreachable.push({ type: 'biome', id: item.id || item.name || ('biome-' + i), x: tx, y: ty });
        }
      }
    }

    return {
      ok: unreachable.length === 0,
      unreachable: unreachable,
      visitedCount: visitedCount,
      cols: cols,
      rows: rows,
      cellSize: cs,
      grid: visited,
      walkable: walkable
    };
  }

  DW.Collision = {
    createSpatialGrid: createSpatialGrid,
    pointToSegmentDistSq: pointToSegmentDistSq,
    isInsideOBB: isInsideOBB,
    getRiverInfo: getRiverInfo,
    queryWater: queryWater,
    resolveMove: resolveMove,
    verifyReachability: verifyReachability
  };
})(typeof window !== 'undefined' ? window : globalThis);
