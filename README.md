# Frame Fling

A simplified Angry Birds-style physics game built with plain HTML, CSS, JavaScript, and Matter.js. Pull the bird back on the slingshot, launch it into block structures, and knock out every pig across three levels.

The project also includes an in-game command debugger for replaying physics frames, jumping to snapshots, launching birds from scripted inputs, and inspecting body state. This makes it easier to tune gameplay without guessing from visuals alone.

## Open The Game

Open the game directly in a browser:

```text
/Users/rcheng/Documents/Github/angryballs/angry-birds.html
```

You can also serve the folder locally:

```bash
python3 -m http.server 8000
```

Then visit:

```text
http://localhost:8000/angry-birds.html
```

## How To Play

- Drag from the slingshot to aim.
- Release to launch the bird.
- Destroy all pigs before running out of birds.
- Use the level buttons to switch between Level 1, Level 2, and Level 3.
- Use Reset to restart the current level.

## Command Debugger

The right-side debugger accepts commands while the game is running.

Useful commands:

```text
help
level <1-3>
pause
resume
step [frames]
goto <frame>
state
state bird
state bodies
state collisions
state <entity_id>
list entities
list snapshots
launch <dx> <dy>
impulse <entity_id> <x> <y>
damage <entity_id> <amount>
set gravity <value>
set timescale <0.1-2>
reset
```

Example scripted launch:

```text
launch -1.25 0.7
step 300
state bodies
```

The debugger is also exposed on `window.FrameFlingDebug` for console-based testing:

```js
FrameFlingDebug.level(2);
FrameFlingDebug.run("launch -1.25 0.7");
FrameFlingDebug.step(300);
FrameFlingDebug.state("bodies");
```

## Physics Notes

The simulation uses Matter.js for rigid-body dynamics, collision response, gravity, sleeping, rotation, and contact resolution. Game-specific logic sits on top of that engine:

- Targets and blocks have health.
- Collision severity is converted into damage.
- Wood, stone, pigs, birds, and ground use different physical material settings.
- Bodies are considered settled only when dynamic objects are slow and supported.
- The debugger records snapshots so `goto <frame>` can restore and replay game state.

This avoids the common failure mode of hand-rolled physics where stacked structures float, rotate wildly, or fail to collapse under impact.

## Files

- `angry-birds.html` - main game page
- `angry-birds.css` - layout, HUD, debugger, and visual styling
- `angry-birds.js` - game logic, levels, renderer, Matter.js simulation, and debugger
- `matter.min.js` - local Matter.js runtime dependency

## Development

No build step is required. Edit the files and reload the browser.

For a quick syntax check:

```bash
node --check angry-birds.js
```

For gameplay tuning, prefer debugger commands over visual guesswork. A good loop is:

```text
reset
launch -1.25 0.7
step 300
state bodies
state collisions
```

Then adjust level geometry, health, or material values based on the reported positions, velocities, support state, and collision history.
