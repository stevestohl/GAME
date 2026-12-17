import React from 'react';
import { snackDefs, trendy, king, boxo, grinald, otto, spicy, burgerCouch, booth } from './snackArt.js';

// 🍔 The Snack Attack deck's lobby cast (run by the same show as the Core crew, in CouchCrew.jsx): a drive-thru
// at closing time. A burger couch scuttles in on french-fry legs, and Trendy Burns, the Bun King and Box O'Bones
// hop onto it. Out-of-Order Otto, the self-order kiosk, stands between the couch and the QR card (the menu board):
// the crew orders from him, he glitches, and the menu board lights up anyway. Lil' Spicy is the pest who yaps at
// the menu board until the Bun King chases him off, and now and then the drive-thru itself pushes up out of the
// lot so Grinald can come out of the door and say hello to everyone, a little too warmly.
//
// The drawings come from snackArt.js (the concept page's art, as SVG markup). Each one is about 230 to 280 units
// tall there, so it's shrunk here to the crew's size: about 100 units, feet at (0, 0). `hip` is how far up from
// its feet a character sits down (the Core crew's is 30), since every mascot's legs are a different length.
// Their animation classes are in styles/snackdeck.css.

// The drawings are big strings, so they're made once, the first time the lobby needs them
let art = null;
const ART = () => {
    if (art) return art;
    const sized = (k, svg) => `<g transform="scale(${k})">${svg}</g>`;
    const couch = burgerCouch();
    // The concept's couch is 220 wide with its seat 64 up: squashed to the crew's couch (200 wide, seat 44 up)
    const squash = (svg) => `<g transform="scale(0.9 0.69)">${svg}</g>`;
    art = {
        defs: snackDefs(),
        trendy: sized(0.42, trendy()),
        king: sized(0.35, king()),
        boxo: sized(0.37, boxo()),
        spicy: sized(0.3, spicy()),
        grinald: sized(0.5, grinald()),
        otto: sized(0.4, otto()),
        booth: booth(),
        couchLegs: couch.legs.map(squash),
        couchBody: squash(couch.back + couch.front),
    };
    return art;
};

// One of the crew: the engine moves the outer group; `crew-fig` bobs as they walk, and the legs inside step
function Mascot({ elRef, name, hip, svg }) {
    return (
        <g ref={elRef} className={`crew-actor snack-actor snack-${name}`} data-look="left" data-hip={hip}>
            <g className="crew-fig" dangerouslySetInnerHTML={{ __html: svg }} />
        </g>
    );
}

// The gradients, patterns and filters every drawing shares (they go first in the crew's <svg>)
export function SnackDefs() {
    return <defs dangerouslySetInnerHTML={{ __html: ART().defs }} />;
}

// 💁‍♀️ Trendy Burns (sits nearest the kiosk, and does the ordering)
export function SnackTrendy({ elRef }) {
    return <Mascot elRef={elRef} name="trendy" hip={19} svg={ART().trendy} />;
}

// 👑 The Bun King (the middle seat; he chases Lil' Spicy off his menu)
export function SnackKing({ elRef }) {
    return <Mascot elRef={elRef} name="king" hip={15} svg={ART().king} />;
}

// 💀 Box O'Bones, CEO
export function SnackBoxo({ elRef }) {
    return <Mascot elRef={elRef} name="boxo" hip={25} svg={ART().boxo} />;
}

// 🌶️ Lil' Spicy: the pest (the Core crew's cat)
export function SnackSpicy({ elRef }) {
    return <Mascot elRef={elRef} name="spicy" hip={10} svg={ART().spicy} />;
}

// 🤡 Grinald: the visitor (the Core crew's Sasquatch), out of the drive-thru's door
export function SnackGrinald({ elRef }) {
    return <Mascot elRef={elRef} name="grinald" hip={30} svg={ART().grinald} />;
}

// 🏪 The drive-thru that pushes up out of the lot (the Core crew's mountain). The engine shows and sizes it.
export function SnackBooth({ mountainRef }) {
    return <g ref={mountainRef} className="snack-booth" style={{ display: 'none' }} dangerouslySetInnerHTML={{ __html: ART().booth }} />;
}

// 🍔 The burger couch, on four french fries. Drawn in couch units (200 wide, the seat 44 up).
export function BurgerCouch({ couchRef }) {
    const { couchLegs, couchBody } = ART();
    return (
        <g ref={couchRef}>
            <g className="couch-legs">
                {couchLegs.map((svg, i) => <g key={i} className="couch-leg" dangerouslySetInnerHTML={{ __html: svg }} />)}
            </g>
            <g className="couch-body" dangerouslySetInnerHTML={{ __html: couchBody }} />
        </g>
    );
}

// 🖥️ Out-of-Order Otto, the self-order kiosk, in couch units (about 38 wide and 105 tall). He stays put.
export function SnackOtto({ ottoRef }) {
    return (
        <g ref={ottoRef} className="snack-otto">
            <g className="snack-otto-fig" dangerouslySetInnerHTML={{ __html: ART().otto }} />
        </g>
    );
}
