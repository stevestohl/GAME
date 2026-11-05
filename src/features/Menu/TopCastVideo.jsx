import React, { useEffect, useRef, useState } from 'react';

/**
 * 🎬 The top of the Top Cast page: a short video that plays once, silently, then melts into a cartoon of its own
 * last frame (the two line up, so the fade looks like he's turning into a drawing). Browsers won't autoplay sound,
 * so the button plays it again from the start with the sound on. Phones that won't autoplay (Low Power Mode) and
 * anyone who has asked their device for less motion go straight to the cartoon.
 */
export default function TopCastVideo() {
    const videoRef = useRef(null);
    const [isCartoon, setIsCartoon] = useState(false);
    const [hasSound, setHasSound] = useState(false);

    useEffect(() => {
        const video = videoRef.current;
        if (!video) return;
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
            setIsCartoon(true);
            return;
        }
        // iPhones only autoplay a video that's muted before it starts, and React doesn't write that into the page
        video.muted = true;
        video.play().catch(() => setIsCartoon(true));
    }, []);

    const handlePlayWithSound = () => {
        const video = videoRef.current;
        video.currentTime = 0;
        video.muted = false;
        setHasSound(true);
        setIsCartoon(false);
        video.play().catch(() => {
            setHasSound(false);
            setIsCartoon(true);
        });
    };

    const handleEnded = () => {
        setHasSound(false);
        setIsCartoon(true);
    };

    return (
        <div className="cast-hero">
            <video
                ref={videoRef}
                className="cast-hero-video"
                src="/video/topcast-hero.mp4"
                poster="/video/topcast-hero.jpg"
                muted
                playsInline
                preload="auto"
                onEnded={handleEnded}
                onError={() => setIsCartoon(true)}
                aria-label="A shirtless, muscular man in a kitchen tastes a slice of cake and smiles"
            />
            <img
                className={`cast-hero-cartoon ${isCartoon ? 'is-on' : ''}`}
                src="/video/topcast-hero-cartoon.jpg"
                alt=""
            />
            {!hasSound && (
                <button type="button" className="cast-hero-sound" onClick={handlePlayWithSound}>
                    🔊 Play with sound
                </button>
            )}
        </div>
    );
}
