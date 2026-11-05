import React, { useEffect, useRef } from 'react';

/**
 * 🎬 The top of the Top Cast page: a short, silent video that plays once and stops on its last frame.
 * That frame is also the still image, for phones that won't autoplay (Low Power Mode) and anyone who
 * has asked their device for less motion.
 */
export default function TopCastVideo() {
    const videoRef = useRef(null);

    useEffect(() => {
        const video = videoRef.current;
        if (!video || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
        // iPhones only autoplay a video that's muted before it starts, and React doesn't write that into the page
        video.muted = true;
        video.play().catch(() => {});   // refused: the still image stays up
    }, []);

    return (
        <video
            ref={videoRef}
            className="cast-hero-video"
            src="/video/topcast-kitchen.mp4"
            poster="/video/topcast-kitchen.jpg"
            muted
            playsInline
            preload="auto"
            aria-label="A cartoon of a muscular man in a cake-logo apron tasting a slice of cake in a kitchen and smiling"
        />
    );
}
