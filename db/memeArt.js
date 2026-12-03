// 🎨 The meme pictures we drew ourselves for 3 Ring Circus. The drawings are in src/features/Mixup/memeArt.js:
// each id here needs a drawing there (and the other way round). The TV draws them, so nothing is downloaded.
const NAMES = {
    'cat-laptop': 'Cat on the laptop',
    'dog-meeting': 'Dog in a meeting',
    'goose-chase': 'The goose chase',
    'trash-king': 'King of the trash',
    'sloth-race': 'First place',
    'penguin-beach': 'Penguin vacation',
    'ghost-mouse': 'Ghost vs. mouse',
    'dino-bed': 'Dinosaur makes the bed',
    'robot-milk': 'Spilled milk',
    'pizza-run': 'The getaway slice',
    'burnt-toast': 'Dinner is served',
    'snowman-sun': 'Snowman in July',
    'cow-moon': 'Cow on the moon',
    'bear-tent': 'Bear in the tent',
    'phone-hospital': 'One percent',
    'wizard-frog': 'The spell went wrong',
    'grandma-guitar': 'Grandma rocks',
    'fish-cat': 'Fish and cat',
    'wall-artist': 'The wall artist',
    'alien-sign': 'Alien with a sign',
    'giant-sandwich': 'One big sandwich',
    'chicken-suitcase': 'Chicken with a suitcase',
    'octopus-busy': 'Busy octopus',
    'desk-papers': 'Buried in paper',
    'sock-dryer': 'The sock thief',
    'bird-alarm': 'Too early',
};

export const isArt = (id) => typeof id === 'string' && id.startsWith('art:');

// How many times each has been played since the server started, so they take turns
const uses = new Map();
export const markArtUsed = (id) => uses.set(id, (uses.get(id) || 0) + 1);

export const artMemes = () => Object.entries(NAMES).map(([key, name]) => {
    const id = `art:${key}`;
    return { _id: id, name, url: id, width: 800, height: 600, timesUsed: uses.get(id) || 0 };
});
