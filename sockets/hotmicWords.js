// 🎤 Hot Mic's phrases: our own list, written for Game Temple. Things you can describe without saying them:
// everyday words and short phrases, nothing obscure, nothing rude. The setup screen's "Words" picker chooses a
// category (src/features/HotMic/hotMicShared.js lists the same ids), or Everything for all of them.

export const CATEGORIES = [
    { id: 'everything', name: 'Everything' },
    { id: 'everyday', name: 'Around the House' },
    { id: 'food', name: 'Food & Drink' },
    { id: 'places', name: 'Places' },
    { id: 'nature', name: 'Animals & Nature' },
    { id: 'doing', name: 'Things to Do' },
    { id: 'people', name: 'People & Jobs' },
    { id: 'sayings', name: 'Sayings' },
    { id: 'sports', name: 'Sports & Games' },
];

export const WORDS = {
    everyday: [
        'Alarm clock', 'Toothbrush', 'Doorbell', 'Remote control', 'Laundry basket', 'Coffee mug', 'Light switch',
        'Shower curtain', 'Refrigerator', 'Vacuum cleaner', 'Pillow fight', 'Junk drawer', 'Ceiling fan', 'Toaster',
        'Bookshelf', 'Welcome mat', 'Picture frame', 'Bath towel', 'Rubber duck', 'Spare key', 'Washing machine',
        'Kitchen sink', 'Garden hose', 'Mailbox', 'Smoke detector', 'Coat hanger', 'Bunk bed', 'Night light',
        'Paper clip', 'Sticky note', 'Phone charger', 'Umbrella', 'Flashlight', 'Hair dryer', 'Ironing board',
        'Dish soap', 'Trash can', 'Window blinds', 'Rocking chair', 'Fridge magnet', 'Teapot', 'Oven mitt',
        'Calendar', 'Wristwatch', 'Sunglasses', 'Backpack', 'Shoelace', 'Pajamas', 'Slippers', 'Bubble wrap',
        'Duct tape', 'Scissors', 'Measuring tape', 'Candle', 'Bed sheets', 'Bathtub', 'Stepladder', 'Lunch box',
        'Piggy bank', 'Board game', 'Puzzle piece', 'Front porch',
    ],
    food: [
        'Peanut butter', 'Pancakes', 'Birthday cake', 'Hot chocolate', 'Spaghetti', 'French fries', 'Popcorn',
        'Ice cream cone', 'Grilled cheese', 'Corn on the cob', 'Fruit salad', 'Chicken soup', 'Scrambled eggs',
        'Orange juice', 'Cotton candy', 'Lemonade', 'Meatball', 'Watermelon', 'Cupcake', 'Breakfast in bed',
        'Bubble gum', 'Sushi', 'Taco', 'Pizza crust', 'Chocolate chip cookie', 'Apple pie', 'Mashed potatoes',
        'Hot dog', 'Pickle', 'Banana split', 'Cheeseburger', 'Milkshake', 'Cereal', 'Toast', 'Pretzel',
        'Pumpkin pie', 'Salt and pepper', 'Maple syrup', 'Garlic bread', 'Strawberry jam', 'Doughnut', 'Waffle',
        'Mac and cheese', 'Lollipop', 'Coconut', 'Pineapple', 'Broccoli', 'Carrot cake', 'Chicken wings',
        'Potato chips', 'Baked beans', 'Smoothie', 'Iced tea', 'Cinnamon roll', 'Gingerbread man', 'Nachos',
        'Peach', 'Lettuce', 'Sandwich', 'Picnic basket',
    ],
    places: [
        'Swimming pool', 'Library', 'Movie theater', 'Airport', 'Train station', 'Grocery store', 'Playground',
        'Beach', 'Hospital', 'Fire station', 'Zoo', 'Museum', 'Bowling alley', 'Car wash', 'Post office',
        'Lighthouse', 'Castle', 'Desert island', 'Haunted house', 'Treehouse', 'Farm', 'Gas station', 'Parking lot',
        'Bakery', 'Barber shop', 'Classroom', 'Waterfall', 'Volcano', 'Space station', 'Igloo', 'Campfire',
        'Roller coaster', 'Amusement park', 'Ice rink', 'Gym', 'Restaurant', 'Coffee shop', 'Hotel lobby',
        'Elevator', 'Escalator', 'Bridge', 'Tunnel', 'Mountain top', 'Jungle', 'Cave', 'Backyard', 'Attic',
        'Basement', 'Garage', 'Laundromat', 'Pet store', 'Bus stop', 'Toy store', 'Ski lodge', 'Mall',
        'City hall', 'Stadium', 'Aquarium', 'Greenhouse', 'Water park',
    ],
    nature: [
        'Elephant', 'Giraffe', 'Penguin', 'Kangaroo', 'Butterfly', 'Spider web', 'Rainbow', 'Thunderstorm',
        'Snowman', 'Sunflower', 'Octopus', 'Jellyfish', 'Shooting star', 'Full moon', 'Tornado', 'Sea turtle',
        'Polar bear', 'Hummingbird', 'Squirrel', 'Raccoon', 'Peacock', 'Flamingo', 'Crocodile', 'Hedgehog',
        'Goldfish', 'Bumblebee', 'Ladybug', 'Caterpillar', 'Puppy', 'Kitten', 'Owl', 'Dolphin', 'Shark',
        'Starfish', 'Seashell', 'Pine cone', 'Palm tree', 'Maple leaf', 'Snowflake', 'Puddle', 'Icicle',
        'Sunset', 'Lightning', 'Earthquake', 'Mud', 'Acorn', 'Cactus', 'Rose bush', 'Seagull', 'Gorilla',
        'Zebra', 'Camel', 'Parrot', 'Skunk', 'Frog', 'Snail', 'Woodpecker', 'Moose', 'Panda', 'Bat',
    ],
    doing: [
        'Brushing your teeth', 'Riding a bike', 'Taking a nap', 'Doing the dishes', 'Walking the dog',
        'Making the bed', 'Building a sandcastle', 'Blowing bubbles', 'Flying a kite', 'Telling a joke',
        'Singing in the shower', 'Baking cookies', 'Taking a selfie', 'Learning to drive', 'Mowing the lawn',
        'Planting a tree', 'Going camping', 'Playing hide and seek', 'Jumping rope', 'Painting a picture',
        'Reading a book', 'Doing a cartwheel', 'Whistling', 'Sneezing', 'Yawning', 'Tying your shoes',
        'Wrapping a present', 'Carving a pumpkin', 'Roasting marshmallows', 'Skipping stones', 'Making a wish',
        'Blowing out candles', 'Snoring', 'Hiccups', 'Moving house', 'Going on vacation', 'Packing a suitcase',
        'Raking leaves', 'Shoveling snow', 'Ordering takeout', 'Waiting in line', 'Clapping', 'Dancing',
        'Juggling', 'Knitting a scarf', 'Climbing a tree', 'Writing a letter', 'Sending a text', 'Taking a bath',
        'Washing the car', 'Folding laundry', 'Feeding the ducks', 'Building a snowman', 'Making pancakes',
        'Telling a secret', 'Getting a haircut', 'Losing your keys', 'Stubbing your toe', 'Brain freeze',
        'Running late',
    ],
    people: [
        'Firefighter', 'Astronaut', 'Lifeguard', 'Teacher', 'Dentist', 'Mail carrier', 'Pilot', 'Chef',
        'Magician', 'Pirate', 'Superhero', 'Detective', 'Farmer', 'Plumber', 'Doctor', 'Nurse', 'Librarian',
        'Lumberjack', 'Cowboy', 'Mermaid', 'Wizard', 'Clown', 'Ballerina', 'Babysitter', 'Bus driver',
        'Scientist', 'Artist', 'Photographer', 'Zookeeper', 'Barber', 'Waiter', 'Referee', 'Coach', 'Judge',
        'Mayor', 'King', 'Queen', 'Knight', 'Ninja', 'Robot', 'Vampire', 'Ghost', 'Grandma', 'Twins',
        'Best friend', 'Neighbor', 'Tour guide', 'Ice cream truck driver', 'Weather reporter', 'News anchor',
        'Rock star', 'DJ', 'Ventriloquist', 'Tightrope walker', 'Mechanic', 'Carpenter', 'Gardener', 'Dog walker',
        'Crossing guard', 'Treasure hunter',
    ],
    sayings: [
        'Piece of cake', 'Break a leg', 'Cold feet', 'Under the weather', 'Spill the beans', 'Hit the road',
        'Raining cats and dogs', 'Once in a blue moon', 'Couch potato', 'Bite the bullet', 'Cool as a cucumber',
        'Easy as pie', 'Night owl', 'Early bird', 'Butterflies in your stomach', 'Hit the hay', 'Walk in the park',
        'Last minute', 'On cloud nine', 'Better late than never', 'Practice makes perfect', 'Time flies',
        'Out of the blue', 'Head over heels', 'Second wind', 'Big cheese', 'Brain storm', 'Sweet tooth',
        'Wild goose chase', 'Green thumb', 'Hold your horses', 'Lend a hand', 'Born yesterday', 'All ears',
        'Elbow grease', 'Fish out of water', 'Blue in the face', 'In the same boat', 'Over the moon',
        'Pie in the sky', 'Cat nap', 'Call it a day', 'Jump the gun', 'Quiet as a mouse', 'Busy as a bee',
        'Top secret', 'Beginner\'s luck', 'Happy birthday', 'Good morning', 'See you later', 'Thank you very much',
        'Long story short', 'No way', 'Peace and quiet', 'Rise and shine', 'Sleep tight', 'Snug as a bug',
        'Finders keepers', 'Fair and square', 'Never mind',
    ],
    sports: [
        'Basketball hoop', 'Soccer ball', 'Home run', 'Touchdown', 'Hockey puck', 'Tennis racket', 'Golf ball',
        'Skateboard', 'Surfboard', 'Bowling pin', 'Finish line', 'Gold medal', 'Trophy', 'Cheerleader',
        'Tug of war', 'Three-legged race', 'Hula hoop', 'Jump shot', 'Penalty kick', 'Slam dunk', 'Free throw',
        'Ice skating', 'Snowboard', 'Skiing', 'Swimming laps', 'Diving board', 'Boxing gloves', 'Karate chop',
        'Marathon', 'Relay race', 'Hopscotch', 'Musical chairs', 'Tag, you\'re it', 'Rock paper scissors',
        'Checkers', 'Chess', 'Deck of cards', 'Dice', 'Jigsaw puzzle', 'Video game', 'Ping pong', 'Badminton',
        'Volleyball net', 'Baseball glove', 'Referee whistle', 'Scoreboard', 'Halftime', 'Overtime', 'Team captain',
        'Warm up', 'Push-ups', 'Yoga mat', 'Bicycle helmet', 'Roller skates', 'Fishing rod', 'Bow and arrow',
        'Frisbee', 'Water balloon', 'Pillow fort', 'Treasure hunt',
    ],
};

/** The phrases a game draws from: one category, or all of them */
export const wordsFor = (category) => {
    if (WORDS[category]) return WORDS[category];
    return [...new Set(Object.values(WORDS).flat())];
};
