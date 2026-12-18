import React, { useEffect, useState } from 'react';
import { onVoiceChange } from '../../voice.js';

/**
 * 🌙 The host: a full moon in a suit, up past his bedtime to read the news. Drawn in code.
 *   mood: 'awake' (heavy eyelids), 'asleep' (he nods off while everyone's thinking) or 'amazed' (a good score)
 *   desk: with his desk and coffee. His mouth moves while the narrator is talking (`talks`).
 */
export default function MoonAnchor({ mood = 'awake', desk = true, talks = false, className = '', label }) {
    const [isTalking, setIsTalking] = useState(false);
    useEffect(() => (talks ? onVoiceChange(setIsTalking) : undefined), [talks]);
    const isAsleep = mood === 'asleep' && !isTalking;
    const lid = { awake: 0.5, asleep: 1, amazed: 0.12 }[isAsleep ? 'asleep' : mood === 'asleep' ? 'awake' : mood];
    return (
        <svg viewBox="0 0 400 360" className={`nq-moon ${isTalking ? 'is-talking' : ''} ${isAsleep ? 'is-asleep' : ''} ${className}`} role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true}>
            <defs>
                <radialGradient id="nqMoonFace" cx="0.4" cy="0.35" r="0.75">
                    <stop offset="0" stopColor="#fffbe9" />
                    <stop offset="0.7" stopColor="#f0e6c6" />
                    <stop offset="1" stopColor="#cfc19a" />
                </radialGradient>
                <linearGradient id="nqSuit" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0" stopColor="#3a4157" />
                    <stop offset="1" stopColor="#1d2130" />
                </linearGradient>
                <clipPath id="nqEyeL"><ellipse cx="163" cy="112" rx="17" ry="18" /></clipPath>
                <clipPath id="nqEyeR"><ellipse cx="237" cy="112" rx="17" ry="18" /></clipPath>
            </defs>
            {/* Suit, shirt and a loosened tie */}
            <g className="nq-moon-body">
                <path d="M78 330 C80 250 130 214 200 214 C270 214 320 250 322 330 Z" fill="url(#nqSuit)" />
                <path d="M160 214 L200 296 L240 214 Z" fill="#fdfdf8" />
                <path d="M190 236 L210 236 L216 254 L206 262 L218 330 L182 330 L194 262 L184 254 Z" fill="#ffd23f" />
                <path d="M194 262 L206 262 M190 284 L212 278 M187 306 L215 299" stroke="#d99f00" strokeWidth="4" />
                <path d="M160 212 L128 238 L176 322 L200 296 Z M240 212 L272 238 L224 322 L200 296 Z" fill="#2a3044" />
                <path d="M248 262 h22 l-3 12 l-8 -5 l-8 5 Z" fill="#f4efe4" />
            </g>
            <g className="nq-moon-head">
                <circle cx="200" cy="118" r="98" fill="url(#nqMoonFace)" />
                <g fill="#d9cba2" opacity="0.75">
                    <circle cx="136" cy="62" r="15" />
                    <circle cx="262" cy="52" r="10" />
                    <circle cx="276" cy="156" r="14" />
                    <circle cx="122" cy="164" r="9" />
                    <circle cx="206" cy="34" r="7" />
                </g>
                {/* Tired eyes: the lids do most of the acting */}
                <g>
                    <ellipse cx="163" cy="112" rx="17" ry="18" fill="#fff" />
                    <ellipse cx="237" cy="112" rx="17" ry="18" fill="#fff" />
                    <circle cx="165" cy="116" r="8" fill="#20242f" />
                    <circle cx="235" cy="116" r="8" fill="#20242f" />
                    <g clipPath="url(#nqEyeL)"><rect className="nq-moon-lid" x="144" y="93" width="38" height="38" fill="#dccfa8" style={{ transform: `translateY(${(lid - 1) * 38}px)` }} /></g>
                    <g clipPath="url(#nqEyeR)"><rect className="nq-moon-lid" x="218" y="93" width="38" height="38" fill="#dccfa8" style={{ transform: `translateY(${(lid - 1) * 38}px)` }} /></g>
                    <path d="M146 136 q17 9 34 0 M220 136 q17 9 34 0" fill="none" stroke="#b7a77c" strokeWidth="4" strokeLinecap="round" />
                    <path d={mood === 'amazed' ? 'M144 80 q18 -12 36 -2 M220 78 q18 -10 36 2' : 'M144 88 q18 -6 36 2 M220 90 q18 -8 36 -2'} fill="none" stroke="#8d7d55" strokeWidth="6" strokeLinecap="round" />
                </g>
                <ellipse className="nq-moon-mouth" cx="200" cy="172" rx="19" ry={isAsleep ? 5 : 3.5} fill="#5b3a2e" />
            </g>
            {isAsleep && (
                <g className="nq-moon-zzz" fill="#ffd23f" fontFamily="Georgia, serif" fontWeight="700">
                    <text x="296" y="66" fontSize="30">z</text>
                    <text x="322" y="42" fontSize="40">z</text>
                    <text x="354" y="20" fontSize="26">z</text>
                </g>
            )}
            {desk && (
                <g>
                    <rect x="24" y="312" width="352" height="48" rx="6" fill="#3c2a1d" />
                    <rect x="14" y="304" width="372" height="14" rx="7" fill="#5c4230" />
                    {/* Tonight's papers, and the coffee */}
                    <path d="M92 304 l8 -10 h66 l8 10 Z" fill="#f4efe4" />
                    <path d="M108 299 h44" stroke="#9c9583" strokeWidth="2.5" />
                    <g>
                        <path d="M296 274 h36 v24 a7 7 0 0 1 -7 7 h-22 a7 7 0 0 1 -7 -7 Z" fill="#ffd23f" />
                        <path d="M332 280 h6 a8 8 0 0 1 0 17 h-6" fill="none" stroke="#ffd23f" strokeWidth="5" />
                        <path className="nq-steam" d="M306 266 q-5 -8 0 -14 t0 -14 M321 266 q-5 -8 0 -14 t0 -14" fill="none" stroke="#a9adb8" strokeWidth="3" strokeLinecap="round" />
                    </g>
                </g>
            )}
        </svg>
    );
}
