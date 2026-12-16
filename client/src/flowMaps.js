// Hand-written flowcharts for the built-in examples, in the same order as CREATIVE_EXAMPLES.
// phase: 'start' runs once, 'loop' repeats, 'event' waits for the visitor.
// lines: 1-based, inclusive, in the example's JavaScript.
// tweak: a value people can play with. See tweaks.js.
export const FLOW_MAPS = [
  {
    phases: {
      start: 'Everything gets built here before it starts moving.',
      loop: 'The code runs this part about 60 times a second, which is why the terrain looks like it’s moving.',
      event: 'Nothing here runs until you resize the window.'
    },
    steps: [
      { id: 'scene', phase: 'start', lines: [3, 18], title: 'Set up the scene', what: 'You start with an empty dark space, some fog, and a camera pointed at it.' },
      { id: 'dot', phase: 'start', lines: [27, 41], title: 'Draw one soft dot', what: 'It’s just a small white circle with a blurry edge, and every point in the terrain is a copy of it.' },
      { id: 'grid', phase: 'start', lines: [43, 54], title: 'Lay out the points', what: 'There are 14,400 points in a flat grid. The code also notes how far each one is from the centre, because the crater uses that later.' },
      { id: 'floor', phase: 'start', lines: [56, 67], title: 'Add a hidden floor', what: 'Without a dark sheet under the points, you’d see straight through the terrain to the other side.' },
      { id: 'terrain', phase: 'start', lines: [69, 81], title: 'Assemble the terrain', what: 'Now the dot, the grid and the floor go together as one object.', tweak: { label: 'Make the dots bigger', from: 'size: 1.8', to: 'size: 4', range: [1, 6, 0.1] } },
      { id: 'breathe', phase: 'loop', lines: [110, 117], title: 'Change the depth', what: 'The crater slowly gets deeper and then shallower again, a bit like breathing.', tweak: { label: 'Make the crater deeper', from: 'depth: 1.7', to: 'depth: 3', range: [0.5, 4, 0.1] } },
      { id: 'shape', phase: 'loop', lines: [83, 91], title: 'Shape the crater', what: 'Every point moves up or down a little. The closer it is to the centre, the further it sinks, and ripples spread out from there.', tweak: { label: 'Tighten the ripples', from: 'distanceFromCenter * 0.34', to: 'distanceFromCenter * 0.9', range: [0.1, 1.5, 0.02], live: true } },
      { id: 'camera', phase: 'loop', lines: [119, 125], title: 'Move the camera', what: 'The camera drifts up and in for a closer look, then goes back to where it started.', tweak: { label: 'Keep the camera low', from: 'y: 76', to: 'y: 24', range: [10, 120, 1] } },
      { id: 'draw', phase: 'loop', lines: [93, 100], title: 'Draw the frame', what: 'Once the terrain has its new shape, the code turns it a tiny bit, draws it, and asks the browser to do it all again.', tweak: { label: 'Spin it faster', from: '+= 0.0008', to: '+= 0.01', range: [0, 0.02, 0.0002], live: true } },
      { id: 'resize', phase: 'event', lines: [102, 108], title: 'Window resizes', what: 'If you resize the window, the camera and canvas adjust so the picture doesn’t stretch.', affects: 'draw' }
    ],
    links: [['scene', 'dot'], ['scene', 'grid'], ['scene', 'floor'], ['dot', 'terrain'], ['grid', 'terrain'], ['floor', 'terrain'], ['breathe', 'shape'], ['shape', 'draw'], ['camera', 'draw']]
  },
  {
    phases: {
      start: 'First the code works out which circles spell LILI.',
      loop: 'The animation plays forwards, then backwards, for as long as the page is open.',
      event: 'Nothing here runs until you move or click.'
    },
    steps: [
      { id: 'address', phase: 'start', lines: [27, 32], title: 'Number the circles', what: 'Each of the 120 circles gets a row and a column, like seats in a theatre.' },
      { id: 'word', phase: 'start', lines: [8, 17], title: 'Spell LILI', what: 'This is the list of circles that make up the four letters.' },
      { id: 'split', phase: 'start', lines: [19, 25], title: 'Split the circles', what: 'The letters and the background move differently, so the code puts them in separate groups.' },
      { id: 'timeline', phase: 'start', lines: [34, 39], title: 'Create the timeline', what: 'The timeline decides how the steps below speed up and slow down.', tweak: { label: 'Make it bouncy', from: "'easeInOutExpo'", to: "'easeOutElastic(1, .5)'" } },
      { id: 'flip', phase: 'loop', lines: [41, 49], title: 'Flip the letters', what: 'The letter circles flip over and shrink, starting in the middle and spreading out.', tweak: { label: 'Shrink them more', from: 'scale: [1, 0.62]', to: 'scale: [1, 0.2]', range: [0.1, 1, 0.02] } },
      { id: 'fade', phase: 'loop', lines: [51, 58], title: 'Fade the background', what: 'At the same time, the other circles fade so you can read the word.', tweak: { label: 'Fade it further', from: 'opacity: [1, 0.32]', to: 'opacity: [1, 0.04]', range: [0, 1, 0.02] } },
      { id: 'colour', phase: 'loop', lines: [60, 66], title: 'Colour the word', what: 'The letters grow back to full size and turn orange.', tweak: { label: 'Make the word blue', from: "backgroundColor: '#ff6b3d'", to: "backgroundColor: '#2f80ff'" } },
      { id: 'tilt', phase: 'event', lines: [71, 76], title: 'Pointer moves', what: 'Move your pointer around and the whole grid tilts with it.', tweak: { label: 'Tilt it further', from: 'horizontal * 12', to: 'horizontal * 45', range: [0, 60, 1], live: true } },
      { id: 'reverse', phase: 'event', lines: [78, 82], title: 'You click', what: 'Click the grid and the animation runs the other way.', affects: 'flip' }
    ],
    links: [['word', 'split'], ['address', 'split'], ['split', 'timeline'], ['flip', 'colour'], ['fade', 'colour']]
  },
  {
    phases: {
      start: 'A little setup before the tree can grow.',
      loop: 'The code wipes the tree and draws a new one about 60 times a second, so it looks like it’s swaying.',
      event: 'Nothing here runs until you move your pointer.'
    },
    steps: [
      { id: 'setup', phase: 'start', lines: [1, 4], title: 'Choose the settings', what: 'These numbers control the tree: how many times it branches, how wide it spreads, and how much shorter each branch gets.', tweak: { label: 'Grow fewer branches', from: 'depth: 9', to: 'depth: 6', range: [3, 10, 1] } },
      { id: 'canvas', phase: 'start', lines: [6, 13], title: 'Fit the canvas', what: 'This makes the canvas fill the window, and it runs again if you resize it.' },
      { id: 'frame', phase: 'loop', lines: [63, 72], title: 'Begin a new frame', what: 'The code clears the canvas, nudges the wind towards your pointer, and starts over from the trunk.', tweak: { label: 'Make the wind stronger', from: '0.5) * 1.8', to: '0.5) * 8', range: [0, 10, 0.2], live: true } },
      { id: 'stem', phase: 'loop', lines: [34, 40], title: 'Draw one stem', what: 'A stem is one curved line, and the wind decides how far it bends.', tweak: { label: 'Thicken the stems', from: 'Math.max(depth * 0.72', to: 'Math.max(depth * 1.8', range: [0.2, 2.4, 0.04], live: true } },
      { id: 'fork', phase: 'loop', lines: [42, 60], title: 'Split into branches', what: 'To grow a left and a right branch, the function calls itself with a slightly shorter length each time. That trick is called recursion.', tweak: { label: 'Lengthen the middle branches', from: 'length * 0.58', to: 'length * 0.95', range: [0.3, 0.95, 0.01], live: true } },
      { id: 'leaf', phase: 'loop', lines: [15, 26], title: 'End with a leaf', what: 'Branches can’t split forever. Once one gets small enough, it ends in a leaf.', tweak: { label: 'Make the leaves longer', from: '3 + depth, 7 + depth', to: '3 + depth, 18 + depth', range: [2, 24, 1], live: true } },
      { id: 'pointer', phase: 'event', lines: [74, 77], title: 'Pointer moves', what: 'Move left or right to change the wind, and up or down to open or close the branches.', affects: 'frame' }
    ],
    links: [['setup', 'canvas'], ['frame', 'stem'], ['stem', 'fork'], ['fork', 'leaf']]
  },
  {
    phases: {
      start: 'This is where the flock gets made.',
      loop: 'Every point moves a tiny bit and gets redrawn, about 60 times a second.',
      event: 'Nothing here runs until you move your pointer or resize the window.'
    },
    steps: [
      { id: 'rules', phase: 'start', lines: [1, 5], title: 'Choose the rules', what: 'Change these numbers to get more points, let them see further, or speed them up.', tweak: { label: 'Add more points', from: 'count: 58', to: 'count: 160', range: [10, 200, 1] } },
      { id: 'create', phase: 'start', lines: [16, 24], title: 'Create the points', what: 'Each point starts somewhere random, heading in a random direction.' },
      { id: 'near', phase: 'loop', lines: [35, 40], title: 'Find neighbours', what: 'A point only cares about the ones close to it, so first it checks who’s nearby.' },
      { id: 'steer', phase: 'loop', lines: [42, 72], title: 'Steer with the group', what: 'Each point tries to go the same way as its neighbours and stay near them, but backs off if it gets too close.', tweak: { label: 'Keep more distance', from: 'distance < 28', to: 'distance < 70', range: [10, 80, 1], live: true } },
      { id: 'avoid', phase: 'loop', lines: [74, 84], title: 'Avoid the pointer', what: 'Bring your pointer close and the points scatter.', tweak: { label: 'Push from further away', from: 'distance < 110', to: 'distance < 280', range: [40, 320, 10], live: true } },
      { id: 'move', phase: 'loop', lines: [93, 104], title: 'Move each point', what: 'All that steering turns into movement here, up to a speed limit. If a point goes off one edge, it comes back on the other side.' },
      { id: 'connect', phase: 'loop', lines: [106, 119], title: 'Connect close points', what: 'Two points that are near each other get a line between them, and the closer they are, the brighter it is.', tweak: { label: 'Brighten the lines', from: '64) * 0.28', to: '64) * 1', range: [0, 1, 0.02], live: true } },
      { id: 'draw', phase: 'loop', lines: [121, 133], title: 'Draw the frame', what: 'The lines and points get drawn here. The old frame only fades a little underneath them, which is what leaves the trails.', tweak: { label: 'Leave longer trails', from: ', .23)', to: ', .04)', range: [0.02, 0.6, 0.01] } },
      { id: 'pointer', phase: 'event', lines: [135, 140], title: 'Pointer moves', what: 'The code keeps track of your pointer, and whether it’s still there, so the points know what to avoid.', affects: 'avoid' },
      { id: 'resize', phase: 'event', lines: [7, 14], title: 'Window resizes', what: 'If you resize the window, the canvas resizes too.', affects: 'draw' }
    ],
    links: [['rules', 'create'], ['near', 'steer'], ['steer', 'move'], ['avoid', 'move'], ['move', 'connect'], ['connect', 'draw']]
  }
];
