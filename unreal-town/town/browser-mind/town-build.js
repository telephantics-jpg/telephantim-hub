// Town Plan loader + Sims Build/Buy Mode (supports both Classic snap-grid and Wild Living Blueprints).
// Reads town_plan.json (25 lots, 11 homes, 132 doors, 86 catalog types, 417 placements)
// and wires every placement and newly built item straight into TownMindEngine.

const GRID_SNAP_M = 0.5;
const PLAYER_PROTECTED_LOT = "L_2_1"; // Main House reserved for Joshua; women never auto-build on it

function snap(v) {
  return Math.round((Number(v) || 0) / GRID_SNAP_M) * GRID_SNAP_M;
}

function mapUseActionsToAdverts(objType) {
  const adverts = {};
  let pose = null;
  let actionType = "use_object";
  let durationS = 45;

  const actions = Array.isArray(objType?.use_actions) ? objType.use_actions : [];
  const first = actions[0];
  if (first) {
    actionType = first.id || "use_object";
    durationS = Math.min(240, Math.max(15, Number(first.duration_s) || 45));
    const anim = String(first.animation_hint || "").toLowerCase();
    if (anim.includes("lie") || anim.includes("sleep")) pose = "lie";
    else if (anim.includes("sit")) pose = "sit";
    else if (anim.includes("play")) pose = "play";

    const sat = first.satisfies || first.needs || {};
    if (Array.isArray(sat)) {
      for (const tag of sat) adverts[String(tag).toLowerCase()] = 16;
    } else if (sat && typeof sat === "object") {
      for (const [k, v] of Object.entries(sat)) adverts[String(k).toLowerCase()] = Number(v) || 14;
    }
  }

  if (Object.keys(adverts).length === 0) {
    const id = String(objType?.id || "").toLowerCase();
    if (id.includes("bed")) { adverts.energy = 24; adverts.comfort = 14; pose = "lie"; actionType = "sleep"; }
    else if (id.includes("sofa") || id.includes("chair")) { adverts.comfort = 16; adverts.energy = 8; pose = "sit"; actionType = "sit"; }
    else if (id.includes("tv") || id.includes("screen")) { adverts.fun = 18; adverts.social = 10; actionType = "turn_on_tv"; }
    else if (id.includes("guitar") || id.includes("piano") || id.includes("lyre") || id.includes("drum") || id.includes("violin")) { adverts.fun = 20; adverts.joy = 15; pose = "play"; actionType = "play_instrument"; }
    else { adverts.curiosity = 10; }
  }
  return { adverts, pose, actionType, durationS };
}

export class TownBuildManager {
  constructor(engine) {
    this.engine = engine;
    this.planMeta = null;
    this.lots = new Map();
    this.homes = new Map();
    this.civic = new Map();
    this.doors = [];
    this.stairs = [];
    this.catalog = new Map(); // typeId -> object_type spec
    this.placements = new Map(); // id -> placement record
    this.walls = new Map(); // id -> wall record
    this.blueprints = new Map(); // id -> ghost blueprint awaiting assembly
    this.buildMode = "classic"; // "classic" | "blueprint"
  }

  setBuildMode(mode) {
    this.buildMode = mode === "blueprint" ? "blueprint" : "classic";
    this.engine.emit("build:mode_changed", { mode: this.buildMode });
    return this.buildMode;
  }

  loadTownPlan(plan) {
    if (!plan || typeof plan !== "object") throw new Error("loadTownPlan requires town_plan.json object");
    this.planMeta = { id: plan.id, title: plan.title, version: plan.version, layout: plan.layout };

    this.lots.clear();
    for (const lot of plan.lots || []) this.lots.set(lot.id, lot);

    this.homes.clear();
    const lotOwner = new Map();
    for (const home of plan.homes || []) {
      this.homes.set(home.id, home);
      if (home.lot && home.owner && home.owner !== "player") {
        lotOwner.set(home.lot, String(home.owner).toLowerCase());
      }
      // Sync woman's homeLot and spawn to the town plan's lot center
      const ownerId = String(home.owner || "").toLowerCase();
      const w = this.engine.women.get(ownerId);
      const lot = this.lots.get(home.lot);
      if (w && lot && Array.isArray(lot.center_m)) {
        w.homeLot = home.lot;
        w.spawn = { x: lot.center_m[0], z: lot.center_m[2] };
        w.position = { x: lot.center_m[0], z: lot.center_m[2] };
      }
    }

    this.civic.clear();
    for (const c of plan.civic || []) this.civic.set(c.id, c);

    this.doors = [...(plan.doors || [])];
    this.stairs = [...(plan.stairs || [])];

    this.catalog.clear();
    for (const t of plan.object_types || []) this.catalog.set(t.id, t);

    this.placements.clear();
    for (const p of plan.placements || []) {
      this._registerPlacement(p, lotOwner.get(p.lot) || null, false);
    }

    const summary = this.getTownSummary();
    this.engine.emit("town:loaded", summary);
    return summary;
  }

  _registerPlacement(p, lotOwnerId = null, emitBuild = false) {
    const objType = this.catalog.get(p.type) || null;
    const { adverts, pose, actionType, durationS } = mapUseActionsToAdverts(objType);
    const posArr = Array.isArray(p.pos_m) ? p.pos_m : [p.position?.x ?? 0, p.position?.y ?? 0, p.position?.z ?? 0];
    const rec = {
      id: String(p.id),
      type: p.type,
      name: objType?.name || p.name || p.type,
      prefabHint: p.prefab_hint || objType?.prefab_hint || p.type,
      lot: p.lot || "L_2_1",
      room: p.room || "main",
      storey: p.storey ?? 0,
      pos: { x: posArr[0], y: posArr[1], z: posArr[2] },
      rotation: Number(p.rotation ?? 0),
      isUserBuilt: Boolean(p.isUserBuilt),
    };
    this.placements.set(rec.id, rec);

    const isBed = String(rec.type).includes("bed");
    this.engine.registerObject({
      id: rec.id,
      name: rec.name,
      category: objType?.category || (isBed ? "bed" : rec.type),
      position: { x: rec.pos.x, z: rec.pos.z },
      ownerId: isBed && lotOwnerId ? lotOwnerId : null,
      adverts,
      pose,
      actionType,
      durationS,
    });

    if (emitBuild) {
      this.engine.emit("build:item_placed", { placement: rec });
      this.engine.onObjectEvent({ type: "place", objectId: rec.id, actorId: "Tele", position: { x: rec.pos.x, z: rec.pos.z } });
    }
    return rec;
  }

  placeItem({ typeId, lotId = "L_2_1", pos = { x: 0, y: 0, z: 0 }, rotation = 0, room = "main", storey = 0, actorId = "player", mode = null }) {
    if (lotId === PLAYER_PROTECTED_LOT && actorId !== "player" && actorId !== "tele") {
      throw new Error("Main House (L_2_1) is reserved for Joshua; women cannot auto-build on it.");
    }
    const useMode = mode || this.buildMode;
    const snapped = { x: snap(pos.x), y: Number(pos.y) || 0, z: snap(pos.z) };
    const id = `build_${typeId}_${Date.now()}_${Math.floor(Math.random() * 1000)}`;

    if (useMode === "blueprint") {
      const bp = {
        id,
        kind: "item",
        type: typeId,
        name: this.catalog.get(typeId)?.name || typeId,
        lot: lotId,
        room,
        storey,
        pos: snapped,
        rotation: Number(rotation) || 0,
        progress: 0, // 0..100
        helpers: [],
      };
      this.blueprints.set(id, bp);
      this.engine.emit("build:blueprint_placed", { blueprint: bp });
      return { status: "blueprint", blueprint: bp };
    }

    const rec = this._registerPlacement({
      id,
      type: typeId,
      lot: lotId,
      room,
      storey,
      pos_m: [snapped.x, snapped.y, snapped.z],
      rotation,
      isUserBuilt: true,
    }, null, true);
    return { status: "placed", placement: rec };
  }

  moveItem(id, { pos, rotation, lotId, room } = {}) {
    const rec = this.placements.get(id);
    if (!rec) return null;
    if (pos) rec.pos = { x: snap(pos.x), y: Number(pos.y ?? rec.pos.y) || 0, z: snap(pos.z) };
    if (typeof rotation === "number") rec.rotation = rotation;
    if (lotId) rec.lot = lotId;
    if (room) rec.room = room;

    const obj = this.engine.objects.get(id);
    if (obj) obj.position = { x: rec.pos.x, z: rec.pos.z };
    this.engine.emit("build:item_moved", { placement: rec });
    return rec;
  }

  removeItem(id) {
    const existed = this.placements.delete(id);
    this.engine.objects.delete(id);
    if (existed) this.engine.emit("build:item_removed", { id });
    return existed;
  }

  placeWall({ lotId = "L_2_1", start = { x: 0, z: 0 }, end = { x: 2, z: 0 }, storey = 0, material = "gilded_steel", actorId = "player", mode = null }) {
    if (lotId === PLAYER_PROTECTED_LOT && actorId !== "player" && actorId !== "tele") {
      throw new Error("Main House (L_2_1) is reserved for Joshua.");
    }
    const useMode = mode || this.buildMode;
    const id = `wall_${Date.now()}_${Math.floor(Math.random() * 1000)}`;
    const wall = {
      id,
      lot: lotId,
      storey,
      material,
      start: { x: snap(start.x), z: snap(start.z) },
      end: { x: snap(end.x), z: snap(end.z) },
    };

    if (useMode === "blueprint") {
      const bp = { id, kind: "wall", wall, lot: lotId, pos: wall.start, progress: 0, helpers: [] };
      this.blueprints.set(id, bp);
      this.engine.emit("build:blueprint_placed", { blueprint: bp });
      return { status: "blueprint", blueprint: bp };
    }

    this.walls.set(id, wall);
    this.engine.emit("build:wall_placed", { wall });
    return { status: "placed", wall };
  }

  removeWall(id) {
    const existed = this.walls.delete(id);
    if (existed) this.engine.emit("build:wall_removed", { id });
    return existed;
  }

  // Wild Living Blueprints: a woman walks over and helps assemble a ghost wall or item.
  contributeBlueprint(blueprintId, womanId, delta = 50) {
    const bp = this.blueprints.get(blueprintId);
    if (!bp) return null;
    const wid = String(womanId).toLowerCase();
    if (!bp.helpers.includes(wid)) bp.helpers.push(wid);
    bp.progress = Math.min(100, bp.progress + Math.max(1, Number(delta) || 25));

    const w = this.engine.women.get(wid);
    if (w) {
      w.needs.joy = Math.min(100, w.needs.joy + 4);
      w.needs.social = Math.min(100, w.needs.social + 3);
      w.skills["habit:build"] = (w.skills["habit:build"] || 0) + 1;
    }

    if (bp.progress >= 100) {
      this.blueprints.delete(blueprintId);
      if (bp.kind === "wall") {
        this.walls.set(bp.id, bp.wall);
        this.engine.emit("build:wall_placed", { wall: bp.wall, builtBy: bp.helpers });
        if (w) this.engine.recordMemory(wid, `Helped Tele assemble a new ${bp.wall.material} wall.`, "build");
        return { completed: true, kind: "wall", wall: bp.wall, helpers: bp.helpers };
      } else {
        const rec = this._registerPlacement({
          id: bp.id,
          type: bp.type,
          lot: bp.lot,
          room: bp.room,
          storey: bp.storey,
          pos_m: [bp.pos.x, bp.pos.y, bp.pos.z],
          rotation: bp.rotation,
          isUserBuilt: true,
        }, null, true);
        if (w) this.engine.recordMemory(wid, `Helped Tele build ${rec.name} in ${rec.room}.`, "build");
        return { completed: true, kind: "item", placement: rec, helpers: bp.helpers };
      }
    }

    this.engine.emit("build:blueprint_progress", { blueprint: bp, womanId: wid });
    return { completed: false, blueprint: bp };
  }

  getCatalog() {
    return [...this.catalog.values()].map((t) => ({ id: t.id, name: t.name, prefabHint: t.prefab_hint, category: t.category || "prop" }));
  }

  getTownSummary() {
    return {
      meta: this.planMeta,
      buildMode: this.buildMode,
      counts: {
        lots: this.lots.size,
        homes: this.homes.size,
        civic: this.civic.size,
        doors: this.doors.length,
        stairs: this.stairs.length,
        catalogTypes: this.catalog.size,
        placements: this.placements.size,
        walls: this.walls.size,
        blueprints: this.blueprints.size,
      },
    };
  }

  serializeBuildState() {
    return {
      buildMode: this.buildMode,
      userPlacements: [...this.placements.values()].filter((p) => p.isUserBuilt),
      walls: [...this.walls.values()],
      blueprints: [...this.blueprints.values()],
    };
  }

  hydrateBuildState(data) {
    if (!data) return;
    if (data.buildMode) this.buildMode = data.buildMode;
    for (const p of data.userPlacements || []) {
      this._registerPlacement({ ...p, pos_m: [p.pos.x, p.pos.y, p.pos.z], isUserBuilt: true }, null, false);
    }
    for (const w of data.walls || []) this.walls.set(w.id, w);
    for (const bp of data.blueprints || []) this.blueprints.set(bp.id, bp);
  }
}
