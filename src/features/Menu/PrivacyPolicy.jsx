import React from 'react';
import { Card } from 'react-bootstrap';
import { Link } from 'react-router-dom';
import BackLink from './BackLink.jsx';
import VoiceChoice from './VoiceChoice.jsx';
import AnalyticsChoice from './AnalyticsChoice.jsx';
import { CONTACT } from '../../contact.js';

/**
 * 🔒 The privacy policy (game-temple.org/privacy), for the site and the iPhone app.
 * Keep it true to the code: what's saved is PromptAnswer, TriviaAnswer and ReshuffledPromptVote
 * (db/recordPromptRound.js, sockets/triviacast_handler.js), SafetyReport and BlockedDevice (sockets/safety.js),
 * plus the browser's local storage keys. Voices: controllers/tts_controller.js (ElevenLabs) and src/voice.js. The narrator's
 * lines saved in `voicelines` (controllers/voiceStore.js) never have a player's nickname or typed words in them.
 * The AI voice question is asked in BeforeYouPlay.jsx. Google Analytics: src/analytics.js.
 * Update the date when the wording changes.
 */
export default function PrivacyPolicy() {
    return (
        <div className="page-container">
            <Card className="main-card">
                <Card.Header className="main-card-header">PRIVACY</Card.Header>
                <Card.Body className="gt-privacy text-start">
                    <h1>Privacy Policy</h1>
                    <p className="gt-privacy-date">Last updated December 9, 2026</p>

                    <p>
                        Game Temple is a set of party games at game-temple.org and in the Game Temple iPhone app.
                        This page explains what the games use, what we keep, and your choices.
                    </p>
                    <p className="gt-privacy-short">
                        The short version: you don't need an account, there are no ads, and we never sell your information.
                        We count visits with Google Analytics, without your nickname or answers.
                    </p>

                    <h2>What you share when you play</h2>
                    <ul>
                        <li>A nickname (one you type, or one we make up for you) and an avatar.</li>
                        <li>
                            Your moves in a game: cards you play, answers you type, lists, captions, drawings, trivia answers and votes.
                            These go to the game server and are shown to the other players in your room, as the game needs.
                            Offensive words in names and typed answers are blocked or starred out.
                        </li>
                        <li>
                            In games with a narrator (on the TV, or on the leader's phone in a game without one), the lines read out loud can include nicknames and answers. They go to an
                            outside AI voice service only if you allow it (see The AI voice).
                        </li>
                        <li>
                            Your answers to the questions we ask before your first game: that you agree to
                            the <Link to="/rules" state={{ from: '/privacy' }}>player rules</Link>, and whether the AI voice may read your words.
                            These are saved on your device. The voice answer also goes to the game server when you join a room or change it
                            during a game, and is kept only while the room is open.
                        </li>
                    </ul>

                    <h2 id="voice">The AI voice</h2>
                    <p>
                        In games with a narrator, it can read nicknames and answers out loud, on the TV or, in a game without one, on the leader's phone. The voice is made by AI at ElevenLabs, an outside
                        company. We ask before your first game, and your nickname and answers go there only if you say yes.
                    </p>
                    <p>
                        If anyone in your room says no, nothing more from that room is sent to ElevenLabs unless they change their answer.
                        The device's own built-in voice reads to the room instead. You can play every game either way.
                    </p>
                    <p>
                        You can change your answer here, at the bottom of the home page, or by tapping the flag at the top during a game.
                    </p>
                    <VoiceChoice />

                    <h2>What we keep</h2>
                    <p>
                        In Couch Cast (on a TV or just phones) and Trivia Cast, we save a record of each round: the room code,
                        your nickname, a random player ID, the card or answer you played (including answers you typed), how long you took,
                        and the points. When you're the judge, we also save which prompt you picked. We use these records only to make
                        the games better, for example to find the prompts and cards people enjoy and the questions that are too hard.
                    </p>
                    <p>
                        Everything else, like lists, drawings, meme captions and scores in other games, is kept only while your room is open.
                    </p>
                    <p>
                        If someone reports a player, we save the report: the game and room code, the reason and any note, both nicknames,
                        what the reported player last typed in that room, and both phones' random IDs. If we block a phone for breaking the
                        rules, we keep its random ID and nickname for as long as it's blocked.
                    </p>

                    <h2 id="analytics">Counting visits</h2>
                    <p>
                        We use Google Analytics to see how many people play, which games they pick, and whether they come back.
                        For each visit it gets the pages you open (without your nickname or room code), when you create, join or
                        start a game and which game it is, your browser, device type and screen size, how you found the site,
                        and your rough location (country, region and city). The location is worked out from your IP address, and
                        Google Analytics doesn't keep the address.
                    </p>
                    <p>
                        To tell a returning visitor from a new one, Google Analytics saves a random ID on your device in two cookies,
                        _ga and _ga_D2Q5XW2VP9. They last up to two years after your latest visit (some browsers keep them for less),
                        unless you clear them or turn counting off below. Google Analytics isn't sent your nickname, your answers,
                        or the random IDs the games use. Google's advertising features are turned off, so none of this is used for
                        ads or to follow you to other apps and sites.
                        In the European Union, the UK and Switzerland, the cookies stay off and visits are counted without them.
                    </p>
                    <p>
                        Google explains how it handles this data
                        in <a href="https://policies.google.com/technologies/partner-sites" target="_blank" rel="noreferrer">How Google uses
                        information from sites or apps that use our services</a>. The site doesn't respond differently to a browser's
                        Do Not Track signal. You can turn counting off on this device instead:
                    </p>
                    <AnalyticsChoice />

                    <h2>On your device</h2>
                    <p>
                        The site saves a few things in your browser's storage so you can rejoin a game after a refresh: a random player ID,
                        your nickname, a game session code, a random ID for this phone (used only for reports, and to keep removed or blocked players out),
                        your answers to the questions before your first game, and settings such as whether the music is muted.
                        Google Analytics adds its two cookies (see Counting visits). There are no advertising cookies.
                    </p>

                    <h2>What we don't do</h2>
                    <ul>
                        <li>No player accounts and no ads.</li>
                        <li>We don't track you across other companies' apps and sites.</li>
                        <li>We don't sell or share your information for marketing.</li>
                        <li>We don't ask for your real name, email, contacts, location, camera or microphone.</li>
                    </ul>

                    <h2>Services we use</h2>
                    <ul>
                        <li>iFastNet hosts the website, Render hosts the game server, and a hosted MongoDB database stores the round records and reports.</li>
                        <li>
                            ElevenLabs makes the narrator's AI voice, if everyone in the room allows it. The line to read is sent from our
                            server, and it can include nicknames and answers. It isn't sent your player ID or your device's address. The rest
                            of the time, the device's own built-in voice reads the line.
                        </li>
                        <li>Some pictures, like the ones added to the meme game, load from Cloudinary.</li>
                        <li>Google Analytics counts visits (see Counting visits).</li>
                    </ul>
                    <p>
                        Like any website, the services your device connects to (iFastNet, Render, Cloudinary and Google) see its IP address and
                        browser type, and may keep standard logs for security and troubleshooting.
                    </p>

                    <h2>The iPhone app</h2>
                    <p>
                        The app shows game-temple.org, so everything above applies to it too, including counting visits. It doesn't
                        collect anything more, and it doesn't track you across other companies' apps or sites.
                        When you connect a TV with AirPlay, the game shows on the TV; nothing about your TV is saved.
                    </p>

                    <h2>Children</h2>
                    <p>
                        Game Temple is for general audiences and isn't directed at children under 13. We don't knowingly collect personal
                        information from children. If you think a child has shared personal information in a game, email us and we'll delete it.
                    </p>

                    <h2>Reporting a player</h2>
                    <p>
                        During a game, tap the flag at the top of your phone to report a player. The first player to join can also remove
                        someone from the room. You can email us about a player too.
                        The <Link to="/rules" state={{ from: '/privacy' }}>player rules</Link> say what isn't allowed.
                    </p>

                    <h2>Deleting your answers</h2>
                    <p>
                        Round records are tied to a nickname and a random ID, not to who you are, and we keep them while they help improve
                        the games. To have yours removed, email us your nickname and the room code (or roughly when you played), and we'll delete them.
                    </p>

                    <h2>Changes</h2>
                    <p>If this policy changes, we'll update this page and the date at the top.</p>

                    <h2>Contact</h2>
                    <p>
                        Questions or requests: <a href={`mailto:${CONTACT}`}>{CONTACT}</a>
                    </p>

                    <BackLink />
                </Card.Body>
            </Card>
        </div>
    );
}
