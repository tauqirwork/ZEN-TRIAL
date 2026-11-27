export class MinimapController {
  constructor(canvas, layout, onTeleport) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.layout = layout;
    this.onTeleport = onTeleport;

    this.pad = 14;
    this.maxW = 12.6;
    this.maxH = 14.1;
    this.scale = Math.min(
      (canvas.width - this.pad * 2) / this.maxW,
      (canvas.height - this.pad * 2) / this.maxH
    );

    canvas.addEventListener('click', (e) => {
      const rect = canvas.getBoundingClientRect();
      const px = ((e.clientX - rect.left) * canvas.width) / rect.width;
      const py = ((e.clientY - rect.top) * canvas.height) / rect.height;
      const wx = (px - this.pad) / this.scale;
      const wz = (py - this.pad) / this.scale;
      this.onTeleport?.(wx, wz);
    });
  }

  toPx(x, z) {
    return [this.pad + x * this.scale, this.pad + z * this.scale];
  }

  render(playerPos, yaw, activeRoomId) {
    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);

    // Rooms
    for (const r of this.layout.rooms) {
      const [x1, z1] = this.toPx(r.bounds.x1, r.bounds.z1);
      const [x2, z2] = this.toPx(r.bounds.x2, r.bounds.z2);
      ctx.fillStyle =
        r.id === activeRoomId
          ? 'rgba(218, 174, 114, 0.28)'
          : r.isOutdoor
            ? 'rgba(130, 170, 145, 0.14)'
            : 'rgba(255, 255, 255, 0.06)';
      ctx.fillRect(x1, z1, x2 - x1, z2 - z1);

      // Compact room label
      ctx.fillStyle = r.id === activeRoomId ? '#f3d49f' : 'rgba(235, 232, 224, 0.65)';
      ctx.font = '600 8.5px Inter, sans-serif';
      ctx.textAlign = 'center';
      const shortName = r.name.replace('Guest / Kids Bedroom', 'Kids Bed').replace('Meditation & Pooja Space', 'Pooja').replace('Living Room Terrace', 'Terrace').replace('Kids / Guest Terrace', 'Bay').replace('Common Washroom & Vanity', 'Bath 2').replace('Master Bathroom', 'M.Bath').replace('Master Bedroom', 'Master').replace('Living Room', 'Living').replace('Dining Area', 'Dining').replace('Dry Balcony', 'Dry');
      ctx.fillText(shortName, (x1 + x2) / 2, (z1 + z2) / 2 + 3);
    }

    // Walls
    for (const w of this.layout.walls) {
      const [x1, z1] = this.toPx(w.x1, w.z1);
      const [x2, z2] = this.toPx(w.x2, w.z2);
      if (w.type === 'door_host') {
        ctx.fillStyle = 'rgba(218, 174, 114, 0.55)';
      } else if (w.type === 'window_host') {
        ctx.fillStyle = 'rgba(122, 194, 224, 0.85)';
      } else if (w.type === 'parapet') {
        ctx.fillStyle = 'rgba(180, 185, 190, 0.6)';
      } else {
        ctx.fillStyle = '#e7e2d9';
      }
      ctx.fillRect(x1, z1, Math.max(1.5, x2 - x1), Math.max(1.5, z2 - z1));
    }

    // Curved terrace bay arc
    for (const cw of this.layout.curvedWalls || []) {
      const [cx, cz] = this.toPx(cw.centerX, cw.centerZ);
      ctx.strokeStyle = 'rgba(180, 185, 190, 0.75)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(cx, cz, cw.radiusOuter * this.scale, (cw.startAngleDeg * Math.PI) / 180, (cw.endAngleDeg * Math.PI) / 180);
      ctx.stroke();
    }

    // Player FOV cone + dot
    const [px, pz] = this.toPx(playerPos.x, playerPos.z);
    const dirX = -Math.sin(yaw);
    const dirZ = -Math.cos(yaw);
    const baseAngle = Math.atan2(dirZ, dirX);

    ctx.fillStyle = 'rgba(240, 185, 108, 0.28)';
    ctx.beginPath();
    ctx.moveTo(px, pz);
    ctx.arc(px, pz, 20, baseAngle - 0.52, baseAngle + 0.52);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#f5ba64';
    ctx.beginPath();
    ctx.arc(px, pz, 4.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#181a1f';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }
}
