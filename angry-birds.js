(() => {
  "use strict";

  const canvas = document.getElementById("game-canvas");
  const ctx = canvas.getContext("2d");
  const levelReadout = document.getElementById("level-readout");
  const frameReadout = document.getElementById("frame-readout");
  const birdReadout = document.getElementById("bird-readout");
  const targetReadout = document.getElementById("target-readout");
  const statusReadout = document.getElementById("status-readout");
  const commandInput = document.getElementById("command-input");
  const debugOutput = document.getElementById("debug-output");
  const toast = document.getElementById("toast");

  const {
    Body,
    Bodies,
    Composite,
    Engine,
    Events,
    Sleeping,
  } = window.Matter;

  const PPU = 100;
  const config = {
    fixedMs: 1000 / 60,
    worldWidth: 16,
    worldHeight: 9,
    groundY: 7.55,
    maxPull: 1.25,
    launchStrength: 1.85,
    snapshotInterval: 30,
    settleFrameMin: 150,
    settleSpeed: 0.08,
    sleepFrames: 55,
    supportTolerance: 0.18,
  };

  const materials = {
    bird: { restitution: 0.28, friction: 0.55, frictionAir: 0.006, density: 0.0022 },
    wood: { restitution: 0.12, friction: 0.82, frictionAir: 0.012, density: 0.0012 },
    stone: { restitution: 0.06, friction: 0.9, frictionAir: 0.01, density: 0.003 },
    target: { restitution: 0.12, friction: 0.72, frictionAir: 0.01, density: 0.0015 },
    ground: { restitution: 0.08, friction: 1 },
  };

  const damageModel = {
    target: { threshold: 2.2, multiplier: 2.7 },
    wood: { threshold: 3.4, multiplier: 1.45 },
    stone: { threshold: 8.5, multiplier: 0.35 },
  };

  const levels = [
    {
      name: "Level 1",
      sling: { x: 2.25, y: 6.35 },
      birds: 3,
      entities: [
        { id: "block_1", type: "block", kind: "wood", shape: "box", x: 10.8, y: 6.875, w: 0.35, h: 1.35, health: 28 },
        { id: "block_2", type: "block", kind: "wood", shape: "box", x: 12.15, y: 6.875, w: 0.35, h: 1.35, health: 28 },
        { id: "block_3", type: "block", kind: "stone", shape: "box", x: 11.48, y: 6.052, w: 1.85, h: 0.3, health: 78 },
        { id: "block_4", type: "block", kind: "wood", shape: "box", x: 11.48, y: 5.43, w: 0.32, h: 0.95, health: 24 },
        { id: "target_1", type: "target", kind: "target", shape: "circle", x: 11.48, y: 7.23, r: 0.32, health: 22 },
        { id: "target_2", type: "target", kind: "target", shape: "circle", x: 11.48, y: 4.655, r: 0.3, health: 20 },
      ],
    },
    {
      name: "Level 2",
      sling: { x: 2.05, y: 6.45 },
      birds: 4,
      entities: [
        { id: "block_1", type: "block", kind: "wood", shape: "box", x: 9.85, y: 6.875, w: 0.34, h: 1.35, health: 26 },
        { id: "block_2", type: "block", kind: "wood", shape: "box", x: 10.9, y: 6.875, w: 0.34, h: 1.35, health: 26 },
        { id: "block_3", type: "block", kind: "wood", shape: "box", x: 9.85, y: 5.72, w: 0.34, h: 0.95, health: 22 },
        { id: "block_4", type: "block", kind: "wood", shape: "box", x: 10.9, y: 5.72, w: 0.34, h: 0.95, health: 22 },
        { id: "block_5", type: "block", kind: "stone", shape: "box", x: 10.38, y: 6.052, w: 1.55, h: 0.28, health: 72 },
        { id: "block_6", type: "block", kind: "wood", shape: "box", x: 10.38, y: 5.103, w: 1.45, h: 0.26, health: 24 },
        { id: "block_7", type: "block", kind: "wood", shape: "box", x: 12.15, y: 6.875, w: 0.42, h: 1.35, health: 30 },
        { id: "target_1", type: "target", kind: "target", shape: "circle", x: 10.38, y: 7.24, r: 0.31, health: 22 },
        { id: "target_2", type: "target", kind: "target", shape: "circle", x: 10.38, y: 4.64, r: 0.29, health: 20 },
        { id: "target_3", type: "target", kind: "target", shape: "circle", x: 12.18, y: 7.25, r: 0.3, health: 14 },
      ],
    },
    {
      name: "Level 3",
      sling: { x: 1.95, y: 6.35 },
      birds: 6,
      entities: [
        { id: "block_1", type: "block", kind: "wood", shape: "box", x: 9.35, y: 6.9, w: 0.32, h: 1.3, health: 24 },
        { id: "block_2", type: "block", kind: "wood", shape: "box", x: 10.15, y: 6.9, w: 0.32, h: 1.3, health: 24 },
        { id: "block_3", type: "block", kind: "wood", shape: "box", x: 9.75, y: 6.14, w: 1.25, h: 0.25, health: 22 },
        { id: "block_4", type: "block", kind: "wood", shape: "box", x: 11.35, y: 6.875, w: 0.34, h: 1.35, health: 26 },
        { id: "block_5", type: "block", kind: "wood", shape: "box", x: 12.5, y: 6.875, w: 0.34, h: 1.35, health: 26 },
        { id: "block_6", type: "block", kind: "stone", shape: "box", x: 11.92, y: 6.052, w: 1.75, h: 0.3, health: 82 },
        { id: "block_7", type: "block", kind: "wood", shape: "box", x: 11.92, y: 5.38, w: 0.32, h: 0.9, health: 22 },
        { id: "block_8", type: "block", kind: "wood", shape: "box", x: 13.22, y: 6.98, w: 0.32, h: 1.1, health: 22 },
        { id: "block_9", type: "block", kind: "wood", shape: "box", x: 13.72, y: 7.035, w: 0.32, h: 1.0, health: 20 },
        { id: "block_10", type: "block", kind: "wood", shape: "box", x: 13.48, y: 7.43, w: 0.95, h: 0.24, health: 18 },
        { id: "target_1", type: "target", kind: "target", shape: "circle", x: 9.75, y: 5.725, r: 0.29, health: 19 },
        { id: "target_2", type: "target", kind: "target", shape: "circle", x: 11.92, y: 7.23, r: 0.32, health: 23 },
        { id: "target_3", type: "target", kind: "target", shape: "circle", x: 11.92, y: 4.615, r: 0.28, health: 19 },
        { id: "target_4", type: "target", kind: "target", shape: "circle", x: 13.48, y: 7.27, r: 0.28, health: 19 },
      ],
    },
  ];

  let currentLevelIndex = 0;
  let engine = null;

  const world = {
    frame: 0,
    entities: [],
    bird: null,
    birdsRemaining: levels[0].birds,
    status: "Ready",
    paused: false,
    dragging: false,
    dragPoint: null,
    collisions: [],
    collisionHistory: [],
    inputEvents: [],
    snapshots: [],
    commandLog: [],
    nextBirdId: 1,
    settledFrames: 0,
  };

  const view = {
    scale: 1,
    offsetX: 0,
    offsetY: 0,
  };

  function currentLevel() {
    return levels[currentLevelIndex];
  }

  function clone(value) {
    return JSON.parse(JSON.stringify(value));
  }

  function px(value) {
    return value * PPU;
  }

  function wu(value) {
    return value / PPU;
  }

  function bodyOptions(kind, label) {
    const mat = materials[kind] || materials.wood;
    return {
      label,
      restitution: mat.restitution,
      friction: mat.friction,
      frictionAir: mat.frictionAir || 0.01,
      density: mat.density || 0.001,
      slop: 0.01,
    };
  }

  function addLog(value) {
    const text = typeof value === "string" ? value : JSON.stringify(value, null, 2);
    world.commandLog.push(text);
    world.commandLog = world.commandLog.slice(-18);
    debugOutput.textContent = world.commandLog.join("\n\n");
    debugOutput.scrollTop = debugOutput.scrollHeight;
  }

  function showToast(message) {
    toast.textContent = message;
    toast.classList.add("is-visible");
    clearTimeout(showToast.timer);
    showToast.timer = setTimeout(() => toast.classList.remove("is-visible"), 1400);
  }

  function makeBody(spec) {
    const options = bodyOptions(spec.kind || spec.type, spec.id);
    let body;
    if (spec.shape === "circle") {
      body = Bodies.circle(px(spec.x), px(spec.y), px(spec.r), options);
    } else {
      body = Bodies.rectangle(px(spec.x), px(spec.y), px(spec.w), px(spec.h), options);
    }
    Sleeping.set(body, true);
    return body;
  }

  function makeEntity(spec) {
    const body = makeBody(spec);
    const entity = {
      id: spec.id,
      type: spec.type,
      kind: spec.kind || spec.type,
      shape: spec.shape,
      w: spec.w || 0,
      h: spec.h || 0,
      r: spec.r || 0,
      health: spec.health ?? 1,
      maxHealth: spec.health ?? 1,
      alive: true,
      body,
    };
    body.plugin.entityId = entity.id;
    Composite.add(engine.world, body);
    return entity;
  }

  function resetEngine() {
    engine = Engine.create({
      enableSleeping: true,
      positionIterations: 10,
      velocityIterations: 8,
      constraintIterations: 2,
    });
    engine.gravity.x = 0;
    engine.gravity.y = 1;
    engine.gravity.scale = 0.00115;

    const ground = Bodies.rectangle(
      px(config.worldWidth / 2),
      px(config.groundY + 0.42),
      px(config.worldWidth + 8),
      px(0.84),
      {
        isStatic: true,
        label: "ground",
        restitution: materials.ground.restitution,
        friction: materials.ground.friction,
      },
    );
    Composite.add(engine.world, ground);

    Events.on(engine, "collisionStart", handleCollisions);
    Events.on(engine, "collisionActive", handleCollisions);
  }

  function resetWorld() {
    resetEngine();
    world.frame = 0;
    world.entities = currentLevel().entities.map(makeEntity);
    world.bird = null;
    world.birdsRemaining = currentLevel().birds;
    world.status = "Ready";
    world.dragging = false;
    world.dragPoint = null;
    world.collisions = [];
    world.collisionHistory = [];
    world.inputEvents = [];
    world.snapshots = [];
    world.nextBirdId = 1;
    world.settledFrames = 0;
    captureSnapshot();
    syncLevelButtons();
    showToast(`${currentLevel().name} reset`);
  }

  function activeEntities() {
    return world.entities.filter((entity) => entity.alive);
  }

  function entityForBody(body) {
    const id = body.plugin?.entityId;
    return id ? world.entities.find((entity) => entity.id === id && entity.alive) : null;
  }

  function makeBirdEntity(id, x, y) {
    const body = Bodies.circle(px(x), px(y), px(0.28), bodyOptions("bird", id));
    const entity = {
      id,
      type: "bird",
      kind: "bird",
      shape: "circle",
      r: 0.28,
      health: 1,
      maxHealth: 1,
      alive: true,
      body,
    };
    body.plugin.entityId = id;
    Composite.add(engine.world, body);
    return entity;
  }

  function createBird() {
    if (world.bird?.alive || world.birdsRemaining <= 0) return null;
    const level = currentLevel();
    const entity = makeBirdEntity(`bird_${world.nextBirdId++}`, level.sling.x, level.sling.y);
    world.entities.push(entity);
    world.bird = entity;
    return entity;
  }

  function launchBird(dx, dy, frame = world.frame, record = true) {
    const bird = createBird();
    if (!bird) return false;
    Sleeping.set(bird.body, false);
    Body.setVelocity(bird.body, {
      x: -dx * config.launchStrength * PPU * 0.1,
      y: -dy * config.launchStrength * PPU * 0.1,
    });
    world.birdsRemaining -= 1;
    world.status = "Flying";
    world.settledFrames = 0;
    if (record) world.inputEvents.push({ frame, type: "launch", dx, dy });
    return true;
  }

  function handleCollisions(event) {
    event.pairs.forEach((pair) => {
      const a = entityForBody(pair.bodyA);
      const b = entityForBody(pair.bodyB);
      if (!a && !b) return;

      const va = pair.bodyA.velocity;
      const vb = pair.bodyB.velocity;
      const relSpeed = Math.hypot(va.x - vb.x, va.y - vb.y);
      const massA = pair.bodyA.isStatic ? pair.bodyB.mass : pair.bodyA.mass;
      const massB = pair.bodyB.isStatic ? pair.bodyA.mass : pair.bodyB.mass;
      const reducedMass = (massA * massB) / Math.max(massA + massB, 0.0001);
      const severity = relSpeed * Math.sqrt(Math.max(reducedMass, 0.001));
      if (severity > 0.45 && ((a?.type === "bird" && b) || (b?.type === "bird" && a))) {
        wakeStructure();
      }

      if (a) applyDamage(a, severity, b?.id || pair.bodyB.label);
      if (b) applyDamage(b, severity, a?.id || pair.bodyA.label);

      if (severity > 0.28) {
        world.collisions.push({
          frame: world.frame,
          level: currentLevelIndex + 1,
          a: a?.id || pair.bodyA.label,
          b: b?.id || pair.bodyB.label,
          impulse: Number(severity.toFixed(3)),
        });
      }
    });
  }

  function applyDamage(entity, severity, source) {
    if (!entity.alive || (entity.type !== "target" && entity.type !== "block")) return;
    const model = entity.type === "target" ? damageModel.target : damageModel[entity.kind] || damageModel.wood;
    if (severity <= model.threshold) return;
    entity.health -= (severity - model.threshold) * model.multiplier;
    if (entity.health <= 0) destroyEntity(entity, source);
  }

  function wakeStructure() {
    activeEntities().forEach((entity) => {
      if (entity.type !== "bird") Sleeping.set(entity.body, false);
    });
  }

  function destroyEntity(entity, source) {
    if (!entity.alive) return;
    entity.alive = false;
    Composite.remove(engine.world, entity.body);
    if (world.bird === entity) world.bird = null;
    world.collisions.push({ frame: world.frame, destroyed: entity.id, source });
  }

  function stepPhysics(recordSnapshot = true) {
    world.frame += 1;
    world.collisions = [];
    wakeUnsupportedBodies();
    Engine.update(engine, config.fixedMs);
    wakeUnsupportedBodies();
    removeFarBirds();
    updateTurnState();
    if (world.collisions.length > 0) {
      world.collisionHistory.push(...world.collisions);
      world.collisionHistory = world.collisionHistory.slice(-100);
    }
    if (recordSnapshot && world.frame % config.snapshotInterval === 0) captureSnapshot();
  }

  function removeFarBirds() {
    if (!world.bird?.alive) return;
    const pos = world.bird.body.position;
    if (wu(pos.x) > config.worldWidth + 8 || wu(pos.y) > config.worldHeight + 5 || wu(pos.x) < -5) {
      destroyEntity(world.bird, "out_of_bounds");
    }
  }

  function wakeUnsupportedBodies() {
    activeEntities().forEach((entity) => {
      if (entity.type === "bird" || !entity.body.isSleeping || isSupported(entity)) return;
      Sleeping.set(entity.body, false);
    });
  }

  function isSupported(entity) {
    const bounds = entity.body.bounds;
    const bottom = wu(bounds.max.y);
    if (bottom >= config.groundY - config.supportTolerance) return true;

    return activeEntities().some((other) => {
      if (other === entity) return false;
      const otherBounds = other.body.bounds;
      const top = wu(otherBounds.min.y);
      const verticalGap = top - bottom;
      if (verticalGap < -0.08 || verticalGap > config.supportTolerance) return false;
      const overlap = Math.min(bounds.max.x, otherBounds.max.x) - Math.max(bounds.min.x, otherBounds.min.x);
      return wu(overlap) > 0.05;
    });
  }

  function updateTurnState() {
    const targets = activeEntities().filter((entity) => entity.type === "target");
    if (targets.length === 0) {
      world.status = "Won";
      return;
    }
    if (world.status !== "Flying") return;
    const dynamic = activeEntities().filter((entity) => !entity.body.isStatic);
    const allSlow = dynamic.every((entity) => {
      const velocity = entity.body.velocity;
      if (entity.type !== "bird" && !isSupported(entity)) return false;
      return (
        entity.body.isSleeping ||
        (Math.hypot(velocity.x, velocity.y) < config.settleSpeed && Math.abs(entity.body.angularVelocity) < 0.01)
      );
    });
    world.settledFrames = allSlow ? world.settledFrames + 1 : 0;
    if (world.frame > config.settleFrameMin && world.settledFrames > config.sleepFrames) {
      if (world.bird?.alive) destroyEntity(world.bird, "turn_end");
      world.bird = null;
      world.status = world.birdsRemaining > 0 ? "Ready" : "Lost";
    }
  }

  function serializeEntity(entity) {
    const body = entity.body;
    return {
      id: entity.id,
      alive: entity.alive,
      health: entity.health,
      position: { x: body.position.x, y: body.position.y },
      velocity: { x: body.velocity.x, y: body.velocity.y },
      angle: body.angle,
      angularVelocity: body.angularVelocity,
      isSleeping: body.isSleeping,
    };
  }

  function captureSnapshot() {
    world.snapshots.push({
      frame: world.frame,
      level: currentLevelIndex + 1,
      entities: activeEntities().map(serializeEntity),
      birdId: world.bird?.id || null,
      birdsRemaining: world.birdsRemaining,
      status: world.status,
      nextBirdId: world.nextBirdId,
      settledFrames: world.settledFrames,
      collisionHistory: clone(world.collisionHistory),
    });
    world.snapshots = world.snapshots.slice(-240);
  }

  function restoreSnapshot(snapshot) {
    currentLevelIndex = Math.max(0, Math.min(levels.length - 1, (snapshot.level || 1) - 1));
    resetEngine();
    world.frame = snapshot.frame;
    world.entities = currentLevel().entities.map(makeEntity);
    snapshot.entities
      .filter((item) => item.id.startsWith("bird_"))
      .forEach((item) => {
        world.entities.push(makeBirdEntity(item.id, wu(item.position.x), wu(item.position.y)));
      });
    world.entities.forEach((entity) => {
      const saved = snapshot.entities.find((item) => item.id === entity.id);
      if (!saved) {
        destroyEntity(entity, "snapshot");
        return;
      }
      entity.alive = saved.alive;
      entity.health = saved.health;
      Body.setPosition(entity.body, saved.position);
      Body.setVelocity(entity.body, saved.velocity);
      Body.setAngle(entity.body, saved.angle);
      Body.setAngularVelocity(entity.body, saved.angularVelocity);
      Sleeping.set(entity.body, saved.isSleeping);
    });
    world.entities = world.entities.filter((entity) => entity.alive);
    world.bird = world.entities.find((entity) => entity.id === snapshot.birdId) || null;
    world.birdsRemaining = snapshot.birdsRemaining;
    world.status = snapshot.status;
    world.nextBirdId = snapshot.nextBirdId;
    world.settledFrames = snapshot.settledFrames;
    world.collisionHistory = clone(snapshot.collisionHistory || []);
    world.collisions = [];
    syncLevelButtons();
  }

  function gotoFrame(frame) {
    const target = Math.max(0, Math.floor(frame));
    const snapshot = [...world.snapshots].reverse().find((item) => item.frame <= target) || world.snapshots[0];
    if (!snapshot) return { error: "No snapshots available" };
    restoreSnapshot(snapshot);
    while (world.frame < target) {
      applyReplayInputsForFrame(world.frame);
      stepPhysics(false);
    }
    world.paused = true;
    return stateSummary();
  }

  function applyReplayInputsForFrame(frame) {
    world.inputEvents
      .filter((event) => event.frame === frame)
      .forEach((event) => {
        if (event.type === "launch") launchBird(event.dx, event.dy, event.frame, false);
      });
  }

  function publicEntity(entity) {
    const body = entity.body;
    return {
      id: entity.id,
      type: entity.type,
      shape: entity.shape,
      alive: entity.alive,
      health: Number(entity.health.toFixed(2)),
      position: { x: Number(wu(body.position.x).toFixed(3)), y: Number(wu(body.position.y).toFixed(3)) },
      velocity: { x: Number(wu(body.velocity.x).toFixed(3)), y: Number(wu(body.velocity.y).toFixed(3)) },
      angle: Number(body.angle.toFixed(3)),
      angularVelocity: Number(body.angularVelocity.toFixed(3)),
      supported: entity.type === "bird" ? true : isSupported(entity),
      asleep: body.isSleeping,
    };
  }

  function stateSummary(selector) {
    const entities = activeEntities();
    const targets = entities.filter((entity) => entity.type === "target");
    const base = {
      frame: world.frame,
      paused: world.paused,
      status: world.status,
      level: currentLevelIndex + 1,
      levelName: currentLevel().name,
      birdsRemaining: world.birdsRemaining,
      targetsRemaining: targets.length,
      snapshots: world.snapshots.map((snapshot) => snapshot.frame),
    };
    if (!selector) return base;
    if (selector === "bodies") return { ...base, entities: entities.map(publicEntity) };
    if (selector === "bird") return { ...base, bird: world.bird ? publicEntity(world.bird) : null };
    if (selector === "collisions") return { ...base, collisions: world.collisionHistory };
    const entity = world.entities.find((item) => item.id === selector);
    return entity ? { ...base, entity: publicEntity(entity) } : { ...base, error: `Unknown entity: ${selector}` };
  }

  function runCommand(rawCommand) {
    const raw = rawCommand.trim();
    if (!raw) return null;
    const [command, ...args] = raw.split(/\s+/);
    let result;
    switch (command.toLowerCase()) {
      case "help":
        result = [
          "help",
          "level <1-3> | next",
          "pause | resume | step [frames]",
          "goto <frame>",
          "state [bird|bodies|collisions|entity_id]",
          "list entities | list snapshots",
          "set gravity <value> | set timescale <0.1-2>",
          "impulse <entity_id> <x> <y>",
          "damage <entity_id> <amount>",
          "launch <dx> <dy>",
          "reset",
        ].join("\n");
        break;
      case "pause":
        world.paused = true;
        result = stateSummary();
        break;
      case "resume":
        world.paused = false;
        result = stateSummary();
        break;
      case "level":
        result = setLevel(Number(args[0]));
        break;
      case "next":
        result = setLevel(currentLevelIndex + 2);
        break;
      case "step": {
        const count = clamp(Number(args[0] || 1), 1, 900);
        for (let i = 0; i < count; i += 1) stepPhysics();
        world.paused = true;
        result = stateSummary();
        break;
      }
      case "goto":
        result = gotoFrame(Number(args[0] || 0));
        break;
      case "state":
        result = stateSummary(args[0] === "entity" ? args[1] : args[0]);
        break;
      case "list":
        result = args[0] === "snapshots"
          ? world.snapshots.map((snapshot) => snapshot.frame)
          : activeEntities().map(publicEntity);
        break;
      case "set":
        result = setConfig(args[0], Number(args[1]));
        break;
      case "impulse":
        result = impulseEntity(args[0], Number(args[1]), Number(args[2]));
        break;
      case "damage":
        result = damageEntity(args[0], Number(args[1]));
        break;
      case "launch":
        result = launchBird(Number(args[0]), Number(args[1])) ? stateSummary("bird") : { error: "Unable to launch" };
        break;
      case "reset":
        resetWorld();
        result = stateSummary();
        break;
      default:
        result = { error: `Unknown command: ${command}`, hint: "Try help" };
    }
    addLog(`> ${raw}\n${typeof result === "string" ? result : JSON.stringify(result, null, 2)}`);
    return result;
  }

  function setLevel(levelNumber) {
    if (!Number.isInteger(levelNumber) || levelNumber < 1 || levelNumber > levels.length) {
      return { error: `Usage: level <1-${levels.length}>` };
    }
    currentLevelIndex = levelNumber - 1;
    resetWorld();
    return stateSummary();
  }

  function setConfig(key, value) {
    if (key === "gravity" && Number.isFinite(value)) {
      engine.gravity.y = value / 9.8;
      return { gravity: value };
    }
    if (key === "timescale" && Number.isFinite(value)) {
      config.fixedMs = (1000 / 60) * clamp(value, 0.1, 2);
      return { fixedMs: config.fixedMs };
    }
    return { error: "Supported keys: gravity, timescale" };
  }

  function impulseEntity(id, x, y) {
    const entity = world.entities.find((item) => item.id === id && item.alive);
    if (!entity || !Number.isFinite(x) || !Number.isFinite(y)) return { error: "Usage: impulse <entity_id> <x> <y>" };
    Sleeping.set(entity.body, false);
    Body.applyForce(entity.body, entity.body.position, { x: x * 0.012, y: y * 0.012 });
    return stateSummary(id);
  }

  function damageEntity(id, amount) {
    const entity = world.entities.find((item) => item.id === id && item.alive);
    if (!entity || !Number.isFinite(amount)) return { error: "Usage: damage <entity_id> <amount>" };
    entity.health -= amount;
    if (entity.health <= 0) destroyEntity(entity, "debug");
    return stateSummary(id);
  }

  function pointerToWorld(event) {
    const rect = canvas.getBoundingClientRect();
    const pixelX = (event.clientX - rect.left) * window.devicePixelRatio;
    const pixelY = (event.clientY - rect.top) * window.devicePixelRatio;
    return {
      x: (pixelX - view.offsetX) / view.scale,
      y: (pixelY - view.offsetY) / view.scale,
    };
  }

  function beginDrag(event) {
    if (world.status !== "Ready" || world.birdsRemaining <= 0) return;
    const point = pointerToWorld(event);
    const sling = currentLevel().sling;
    if (Math.hypot(point.x - sling.x, point.y - sling.y) > 1.4) return;
    world.dragging = true;
    world.dragPoint = clampPull(point);
    world.paused = false;
  }

  function moveDrag(event) {
    if (!world.dragging) return;
    world.dragPoint = clampPull(pointerToWorld(event));
  }

  function endDrag() {
    if (!world.dragging || !world.dragPoint) return;
    const sling = currentLevel().sling;
    const dx = world.dragPoint.x - sling.x;
    const dy = world.dragPoint.y - sling.y;
    world.dragging = false;
    world.dragPoint = null;
    if (Math.hypot(dx, dy) < 0.12) return;
    launchBird(dx, dy);
  }

  function clampPull(point) {
    const sling = currentLevel().sling;
    const dx = point.x - sling.x;
    const dy = point.y - sling.y;
    const length = Math.hypot(dx, dy);
    if (length <= config.maxPull) return point;
    const scale = config.maxPull / length;
    return { x: sling.x + dx * scale, y: sling.y + dy * scale };
  }

  function render() {
    resizeCanvas();
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    drawBackdrop();
    drawSling();
    if (world.dragging && world.dragPoint) drawDragPreview();
    activeEntities().forEach(drawEntity);
    updateHud();
    requestAnimationFrame(render);
  }

  function drawBackdrop() {
    ctx.save();
    ctx.fillStyle = "#71a454";
    const ground = worldToScreen(0, config.groundY).y;
    ctx.fillRect(0, ground, canvas.width, canvas.height - ground);
    ctx.fillStyle = "rgba(255,255,255,0.35)";
    for (let i = 0; i < 5; i += 1) {
      const cloud = worldToScreen(2 + i * 3.8, 1.1 + (i % 2) * 0.35);
      ctx.beginPath();
      ctx.ellipse(cloud.x, cloud.y, 0.7 * view.scale, 0.22 * view.scale, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawSling() {
    const sling = worldToScreen(currentLevel().sling.x, currentLevel().sling.y);
    ctx.save();
    ctx.strokeStyle = "#6b3f20";
    ctx.lineWidth = 9;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(sling.x - 22, sling.y + 70);
    ctx.lineTo(sling.x - 7, sling.y);
    ctx.moveTo(sling.x + 22, sling.y + 70);
    ctx.lineTo(sling.x + 7, sling.y);
    ctx.stroke();
    ctx.restore();
  }

  function drawDragPreview() {
    const sling = worldToScreen(currentLevel().sling.x, currentLevel().sling.y);
    const point = worldToScreen(world.dragPoint.x, world.dragPoint.y);
    ctx.save();
    ctx.strokeStyle = "#3f2a1d";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(sling.x - 7, sling.y);
    ctx.lineTo(point.x, point.y);
    ctx.lineTo(sling.x + 7, sling.y);
    ctx.stroke();
    ctx.fillStyle = "#d94235";
    ctx.beginPath();
    ctx.arc(point.x, point.y, 0.28 * view.scale, 0, Math.PI * 2);
    ctx.fill();
    drawTrajectory(world.dragPoint.x - currentLevel().sling.x, world.dragPoint.y - currentLevel().sling.y);
    ctx.restore();
  }

  function drawTrajectory(dx, dy) {
    let vx = -dx * config.launchStrength * 10;
    let vy = -dy * config.launchStrength * 10;
    const start = currentLevel().sling;
    ctx.fillStyle = "rgba(23, 32, 42, 0.42)";
    for (let i = 0; i < 56; i += 3) {
      const t = i / 60;
      const x = start.x + vx * t;
      const y = start.y + vy * t + 0.5 * 9.8 * t * t;
      if (y > config.groundY) break;
      const point = worldToScreen(x, y);
      ctx.beginPath();
      ctx.arc(point.x, point.y, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawEntity(entity) {
    const body = entity.body;
    const point = worldToScreen(wu(body.position.x), wu(body.position.y));
    ctx.save();
    ctx.translate(point.x, point.y);
    ctx.rotate(body.angle);
    if (entity.shape === "circle") {
      const radius = entity.r * view.scale;
      ctx.fillStyle = entity.type === "bird" ? "#d94235" : "#4f9f5a";
      ctx.beginPath();
      ctx.arc(0, 0, radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(radius * 0.28, -radius * 0.25, radius * 0.16, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = entity.kind === "stone" ? "#8b949e" : "#b8793a";
      ctx.fillRect((-entity.w * view.scale) / 2, (-entity.h * view.scale) / 2, entity.w * view.scale, entity.h * view.scale);
      ctx.strokeStyle = "rgba(23, 32, 42, 0.18)";
      ctx.lineWidth = 2;
      ctx.strokeRect((-entity.w * view.scale) / 2, (-entity.h * view.scale) / 2, entity.w * view.scale, entity.h * view.scale);
    }
    if (entity.type === "target" || entity.type === "block") drawHealth(entity);
    ctx.restore();
  }

  function drawHealth(entity) {
    const width = (entity.shape === "circle" ? entity.r * 2 : entity.w) * view.scale;
    const y = -(entity.shape === "circle" ? entity.r : entity.h / 2) * view.scale - 10;
    ctx.fillStyle = "rgba(23, 32, 42, 0.2)";
    ctx.fillRect(-width / 2, y, width, 4);
    ctx.fillStyle = entity.type === "target" ? "#e7ad35" : "#f3d08d";
    ctx.fillRect(-width / 2, y, width * clamp(entity.health / entity.maxHealth, 0, 1), 4);
  }

  function updateHud() {
    const targets = activeEntities().filter((entity) => entity.type === "target").length;
    levelReadout.textContent = String(currentLevelIndex + 1);
    frameReadout.textContent = String(world.frame);
    birdReadout.textContent = String(world.birdsRemaining);
    targetReadout.textContent = String(targets);
    statusReadout.textContent = world.paused ? `${world.status} / Paused` : world.status;
    document.getElementById("pause-button").textContent = world.paused ? "Resume" : "Pause";
  }

  function syncLevelButtons() {
    document.querySelectorAll(".level-button").forEach((button) => {
      button.classList.toggle("is-active", Number(button.dataset.level) === currentLevelIndex + 1);
    });
  }

  function resizeCanvas() {
    const rect = canvas.getBoundingClientRect();
    const width = Math.max(320, Math.floor(rect.width * window.devicePixelRatio));
    const height = Math.max(240, Math.floor(rect.height * window.devicePixelRatio));
    if (canvas.width === width && canvas.height === height) return;
    canvas.width = width;
    canvas.height = height;
    updateViewTransform();
  }

  function updateViewTransform() {
    view.scale = Math.min(canvas.width / config.worldWidth, canvas.height / config.worldHeight);
    view.offsetX = (canvas.width - config.worldWidth * view.scale) / 2;
    view.offsetY = (canvas.height - config.worldHeight * view.scale) / 2;
  }

  function worldToScreen(x, y) {
    return {
      x: view.offsetX + x * view.scale,
      y: view.offsetY + y * view.scale,
    };
  }

  function tick() {
    if (!world.paused) stepPhysics();
    setTimeout(tick, config.fixedMs);
  }

  function clamp(value, min, max) {
    return Math.min(max, Math.max(min, value));
  }

  canvas.addEventListener("pointerdown", beginDrag);
  canvas.addEventListener("pointermove", moveDrag);
  window.addEventListener("pointerup", endDrag);
  document.getElementById("run-command").addEventListener("click", () => {
    runCommand(commandInput.value);
    commandInput.value = "";
  });
  commandInput.addEventListener("keydown", (event) => {
    if (event.key === "Enter") {
      runCommand(commandInput.value);
      commandInput.value = "";
    }
  });
  document.getElementById("pause-button").addEventListener("click", () => {
    world.paused = !world.paused;
    addLog(world.paused ? "> pause" : "> resume");
  });
  document.getElementById("step-button").addEventListener("click", () => runCommand("step 1"));
  document.getElementById("reset-button").addEventListener("click", () => runCommand("reset"));
  document.querySelectorAll(".level-button").forEach((button) => {
    button.addEventListener("click", () => runCommand(`level ${button.dataset.level}`));
  });

  window.FrameFlingDebug = {
    run: runCommand,
    goto: gotoFrame,
    state: stateSummary,
    level: setLevel,
    step(frames = 1) {
      const count = clamp(Number(frames), 1, 900);
      for (let i = 0; i < count; i += 1) stepPhysics();
      world.paused = true;
      return stateSummary();
    },
  };

  resetWorld();
  addLog("Matter.js physics active. Try: help, launch -1 0.5, goto 120, state bodies.");
  tick();
  render();
})();
