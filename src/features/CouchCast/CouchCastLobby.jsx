import React, { useEffect, useRef, useState } from "react";
import { Card, Badge, ListGroup, ListGroupItem } from 'react-bootstrap';
import { QRCodeSVG } from 'qrcode.react'; 
import { startLobbyMusic, stopLobbyMusic } from './lobbyMusic.js';
import { Avatar } from '../../avatars.jsx';
import useAutoScrollList from '../../hooks/useAutoScrollList.js';
import useLobbyPlayerSizes from '../../hooks/useLobbyPlayerSizes.js';
import { isIPhone, isHomeScreenApp } from '../../fullscreen.js';
import { JOIN_ADDRESS } from '../../joinAddress.js';
import { useCast, startCasting } from '../../cast/castSender.js';
import CouchCrew from './CouchCrew.jsx';
import Snowfall from './Snowfall.jsx';
import Petalfall from './Petalfall.jsx';
import QuizShow from '../TriviaCast/QuizShow.jsx';
import CircusShow from '../Mixup/CircusShow.jsx';
import FakeOutSpyShow from '../FakeOut/FakeOutSpyShow.jsx';

// `crew`: the couch and its characters crawl in under the players card (Couch Cast's decks;
// `crewTheme` says which cast, and the Holiday deck also gets snow; 'snacks' is Snack Attack's drive-thru). `scoreFor`: a player's lobby game score, if the game has one
// `quizShow`: game show contestants take the couch's spot under the players card (Trivia Cast)
// `circusShow`: two clowns do the same (Temple Mix Up)
// `stage`: something of the game's own there instead, drawn by the game (the news quiz's host); `qrColor`: the QR code's colour
// Players go two to a row with small avatars, scrolling if there are more than fit, and "Waiting for..." sits beside "Players" to leave them room
export default function CouchCastLobby({ roomCode, players = [], title = 'Couch Cast Room Created' , musicTrack = 'default', crew = false, crewTheme = 'core', scoreFor, quizShow = false, circusShow = false, spyShow = false, stage = null, qrColor = '#014eb6' }) {
  const [isPortrait, setIsPortrait] = useState(false);
  const stageRef = useRef(null);    // 🛋️ where the couch sits
  const screenRef = useRef(null);   // the QR card: the crew's "TV"
  const qrRef = useRef(null);
  const playersRef = useRef(null);
  // 📺 In Chrome, the "Cast now" banner opens Chrome's list of TVs (src/cast/castSender.js). Chrome doesn't look for
  // TVs until someone uses Cast, so it can't wait for Chrome to say there's one: until it does, the banner also
  // mentions mirroring, for a Chrome with no Chromecast or Google TV around.
  const cast = useCast();
  const canCastFromHere = cast.canCast && !cast.connected;

  useAutoScrollList(playersRef);

  useEffect(() => {
    // Check orientation on load and resize
    const checkOrientation = () => {
      setIsPortrait(window.innerHeight > window.innerWidth);
    };
    
    checkOrientation();
    window.addEventListener('resize', checkOrientation);

    // Usually already playing (started by the tap that created the room); this covers a refresh
    startLobbyMusic(musicTrack);

    return () => {
      stopLobbyMusic();
      window.removeEventListener('resize', checkOrientation);
    };
  }, []); 

  const showIPhoneTip = isIPhone() && !isHomeScreenApp();

  const activePlayers = players.filter(player => !player.isCaster);
  const hostPlayer = activePlayers.find(player => player.isPlayerHost);
  const hostName = hostPlayer ? hostPlayer.name : "the first player";
  const hasStage = crew || quizShow || circusShow || spyShow || !!stage;   // something lives under the players card
  // 👥 A few players fill the card; more share it (two columns from three)
  const sizes = useLobbyPlayerSizes(playersRef, activePlayers.length);
  const joinUrl = `${window.location.origin}/join?room=${roomCode || ''}`;

  const waitingLine = (
    <div 
      className="text-dark fw-semibold px-2 py-1 border border-primary border-dashed rounded text-center text-truncate"
      style={{ 
        backgroundColor: 'rgba(255, 255, 255, 0.5)',
        fontSize: 'clamp(0.7rem, 1.7vh, 1rem)',
        minWidth: 0,   // beside the title: a long name gets cut off, not the title
      }}
    >
      {activePlayers.length < 1 
        ? "Waiting for players..." 
        : `Waiting for ${hostName}...`}
    </div>
  );


  return (
 <div className={`fullscreen-gameplay-container cc-lobby ${crew ? `has-crew crew-${crewTheme}` : ''} ${quizShow || circusShow || spyShow || stage ? 'has-crew' : ''}`}>
  {crew && crewTheme === 'holiday' && !isPortrait && <Snowfall />}
  {crew && crewTheme === 'spring' && !isPortrait && <Petalfall />}
  {circusShow && !isPortrait && <CircusShow stageRef={stageRef} screenRef={screenRef} playerCount={activePlayers.length} />}
  {quizShow && !isPortrait && <QuizShow stageRef={stageRef} screenRef={screenRef} playerCount={activePlayers.length} />}
  {spyShow && !isPortrait && <FakeOutSpyShow stageRef={stageRef} screenRef={screenRef} />}
  {crew && !isPortrait && <CouchCrew stageRef={stageRef} screenRef={screenRef} qrRef={qrRef} playerCount={activePlayers.length} theme={crewTheme} />}
  
  {/* --- LANDSCAPE REMINDER OVERLAY --- */}
  {isPortrait && (
    <div className="landscape-overlay">
      <svg viewBox="0 0 24 24" className="rotate-device-icon">
        <path d="M16 1H8C6.9 1 6 1.9 6 3V21C6 22.1 6.9 23 8 23H16C17.1 23 18 22.1 18 21V3C18 1.9 17.1 1 16 1ZM16 19H8V5H16V19Z" />
      </svg>
      <h2 className="fw-bold mb-3">Rotate Your Device</h2>
      <p className="fs-5">Couch Cast is best experienced in landscape mode!</p>
    </div>
  )}

  {/* Tight padding all round (the screen itself adds none here, see .cc-lobby): the bottom lines up
      the tips with the room code pill in the corner */}
  <div className="d-flex flex-column h-100 px-3 pt-2 pb-2 w-100">
    
    {/* Main title uses clamp() to shrink gracefully on short viewports */}
    <h2 className="fullscreen-gameplay-header">
      {title}
    </h2>

    {/* 📺 Step one: get this screen onto the TV (a tap casts it, when Chrome has found a Chromecast or Google TV) */}
    {(() => {
      const icon = (
        <svg viewBox="0 0 100 100" className="cc-cast-now-icon" aria-hidden="true">
          <path d="M8 34 V26 a8 8 0 0 1 8 -8 H84 a8 8 0 0 1 8 8 V70 a8 8 0 0 1 -8 8 H56" />
          <circle cx="12" cy="76" r="4" className="cc-cast-now-dot" />
          <path d="M8 60 a18 18 0 0 1 18 18" />
          <path d="M8 46 a32 32 0 0 1 32 32" />
        </svg>
      );
      if (canCastFromHere) {
        return (
          <button type="button" className="cc-cast-now is-button" onClick={startCasting}>
            {icon}
            <span>
              {cast.available
                ? <><strong>Cast now to screen!</strong> Tap here to cast to your TV, then everyone scans the code to join.</>
                : <><strong>Cast now to screen!</strong> Tap here to cast to a Chromecast or Google TV (or mirror this device to your TV), then everyone scans the code to join.</>}
            </span>
          </button>
        );
      }
      return (
        <div className="cc-cast-now">
          {icon}
          <span>
            <strong>Cast now to screen!</strong> Mirror this device to your TV, then everyone scans the code to join.
          </span>
        </div>
      );
    })()}
        <div className="row flex-grow-1 gx-3 gy-0" style={{ minHeight: 0 }}>
          
          {/* --- LEFT COLUMN: QR CODE FLOATING CARD --- */}
          <div className="col-6 d-flex flex-column h-100 cc-lobby-screen-col">
            <div className="shining-border-wrapper" ref={screenRef}>
              <Card className="fullscreen-gameplay-card" style={{ backgroundColor: 'rgba(255, 255, 255, 0.4)', backdropFilter: 'blur(10px)' }}>
                <Card.Body className="d-flex flex-column align-items-center justify-content-between p-2 p-md-3 overflow-hidden" style={{ minHeight: 0 }}>
                  
                  {/* "Scan to join Room ABCD" on one line, so the QR code gets the room */}
                  <Card.Title 
                    className="fw-bold text-dark mb-1 text-center flex-shrink-0"
                    style={{ fontSize: 'clamp(0.9rem, 2.6vh, 1.5rem)' }}
                  >
                    Scan to join Room <span className="cc-lobby-code">{roomCode}</span>
                  </Card.Title>
                  
                  {/* QR code container bound dynamically by available height; on a tall screen it stops
                      growing at 60vh, and my-auto centers it in the space left under the title */}
                  <div ref={qrRef} className="bg-white rounded shadow-sm d-flex justify-content-center align-items-center border flex-grow-1 p-2 my-auto cc-lobby-qr" style={{ minHeight: 0, aspectRatio: '1/1', maxHeight: '60vh' }}>
                    <QRCodeSVG 
                      value={joinUrl} 
                      style={{ width: '100%', height: '100%', maxWidth: '100%', maxHeight: '100%', objectFit: 'contain' }}
                      fgColor={crew && crewTheme === 'jeffinitely' ? '#3d1a7a' : crew && crewTheme === 'spring' ? '#17603a' : crew && crewTheme === 'snacks' ? '#8f1420' : qrColor}   // 📼 deep purple on the Jeffinitely deck, 🌷 leaf green on Full Bloom, 🍔 ketchup on Snack Attack
                      level="H" 
                      includeMargin={false}
                    />
                  </div>

                  {/* No camera: where to type the code */}
                  <div className="cc-lobby-type">
                    No camera? Go to <strong>{JOIN_ADDRESS}</strong> and enter <strong>{roomCode}</strong>
                  </div>
                  
                </Card.Body>
              </Card>
            </div>
          </div>

          {/* --- RIGHT COLUMN: PLAYERS FLOATING CARD (and with the crew, the couch underneath) --- */}
          <div className="col-6 d-flex flex-column h-100">
            <div className="shining-border-wrapper" style={hasStage ? { height: 'auto', flex: '1 1 0', minHeight: 0 } : undefined}>
              <Card className="fullscreen-gameplay-card" style={{ backgroundColor: 'rgba(255, 255, 255, 0.4)', backdropFilter: 'blur(10px)' }}>
                <Card.Body className="d-flex flex-column" style={{ padding: 'clamp(0.4rem, 1.5vh, 1rem) clamp(0.5rem, 3vh, 1.5rem)', minHeight: 0 }}>
                  <div className="d-flex justify-content-between align-items-center gap-2 flex-shrink-0 mb-1">
                    <h5 
                      className="text-start mb-0 fw-semibold flex-shrink-0 text-dark"
                      style={{ fontSize: 'clamp(0.9rem, 2.2vh, 1.3rem)' }}
                    >
                      Players ({activePlayers.length}):
                    </h5>
                    {waitingLine}
                  </div>
                  
                  <ListGroup ref={playersRef} className="text-start flex-grow-1 custom-scrollbar overflow-auto bg-transparent border-0 cc-lobby-players-grid" style={{ minHeight: 0, ...sizes.gridStyle }}>
                    {activePlayers.map((player) => (
                      <ListGroupItem key={player.id} className="d-flex justify-content-between align-items-center border-0 border-bottom border-secondary px-2 py-1 bg-transparent text-dark">
                        <span className="d-flex align-items-center gap-2 fw-bold" style={{ maxWidth: '78%', minWidth: 0, fontSize: `${sizes.font}px` }}>
                          <Avatar id={player.avatar} name={player.name} size={Math.max(56, sizes.avatar)} style={{ width: sizes.avatar, height: sizes.avatar, flexShrink: 0 }} />
                          <span className="text-truncate">{player.name}</span>
                        </span>
                        {scoreFor?.(player) > 0 && <span className="fw-bold ms-auto me-2 text-nowrap" style={{ fontSize: `${Math.max(13, sizes.font * 0.8)}px` }}>🎯 {scoreFor(player)}</span>}
                        {player.isPlayerHost && (
                          <Badge bg="primary" className="rounded-pill px-2 py-1 shadow-sm" style={{ fontSize: `${Math.max(11, sizes.font * 0.55)}px` }}>Host</Badge>
                        )}
                        {/* 🤖 A computer player the leader added */}
                        {player.isBot && (
                          <Badge bg="secondary" className="rounded-pill px-2 py-1 shadow-sm" style={{ fontSize: `${Math.max(11, sizes.font * 0.55)}px` }}>🤖 Bot</Badge>
                        )}
                      </ListGroupItem>
                    ))}
                    {activePlayers.length === 0 && (
                      <div className="text-secondary fst-italic mt-1" style={{ fontSize: 'clamp(0.8rem, 1.8vh, 1.1rem)', gridColumn: '1 / -1' }}>No players yet...</div>
                    )}
                  </ListGroup>

                </Card.Body>
              </Card>
            </div>
            {/* The couch's spot gives up room as the players list grows */}
            {hasStage && (
              <div ref={stageRef} className="cc-crew-stage" style={{ '--crowd': Math.max(0, activePlayers.length - 4) }}>{stage}</div>
            )}
          </div>
          
        </div>

        {/* 🔋 Battery saver lets the screen go to sleep mid-game */}
        <div className="cc-lobby-tip">
          🔋 For the best experience, turn off Battery Saver / Low Power Mode on this device so the screen stays awake.
        </div>

        {/* 📱 iPhones can't go fullscreen: show how to get rid of the browser bar (see src/fullscreen.js) */}
        {showIPhoneTip && (
          <div className="cc-lobby-tip">
            📱 Swipe up to hide the browser bar, or tap Share → Add to Home Screen for true full screen.
          </div>
        )}
      </div>
    </div>
  );
}