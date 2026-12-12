import React, { useState } from 'react';
import { Card, Button, Spinner } from 'react-bootstrap';
import { QRCodeSVG } from 'qrcode.react';
import { Avatar } from '../../avatars.jsx';
import { JOIN_ADDRESS } from '../../joinAddress.js';
import { AddBotButton, BotTag, botsOf } from './BotControls.jsx';

/**
 * 🏛️ The waiting room for the games played on just phones (Couch Cast, Trivia Cast, List Cast, Word Weave, Dice Cast, Hot Mic, Fake Out and Tic-Tac-Toe, no TV):
 * the game's own moving picture, the code and QR to get friends in, who's here, and the leader's glossy start
 * button under the players and the settings line.
 *
 *   game:      which picture ('trivia', 'prompt2', 'listopia', 'tictactoe', 'wordweave', 'dicecast', 'hotmic', 'fakeout')
 *   players:   [{ id, name, avatar }]; `meId` marks yours
 *   onStart:   the leader's button (leave it out for no button; Tic-Tac-Toe's is "Play the computer")
 *   startLabel, startDisabledLabel: its words, ready and not ready; `canStart` says which
 *   status:    the line for everyone else ("Waiting for Ann to start the game...")
 *   children:  anything a game adds under the players (Hot Mic: the two teams)
 *   🤖 onAddBot, onRemoveBot(botId), canAddBot: the leader's computer players (bots show in the players with a "bot" tag)
 *
 * 📢 data-gt-ad-spot="lobby": the iPhone app's ads test build may show a banner under the page here (see LobbyGameCard.jsx)
 */
export default function TempleWaitingRoom({ game, title, roomCode, players = [], meId, onStart, canStart = true, startLabel = 'Start Game', startDisabledLabel, status, children, onAddBot, onRemoveBot, canAddBot = true }) {
    const [copied, setCopied] = useState(false);
    const joinUrl = `${window.location.origin}/join?room=${roomCode || ''}`;
    const Picture = PICTURES[game];

    const handleInvite = async () => {
        try {
            if (navigator.share) {
                await navigator.share({ title, text: `Join my ${title} game! Room code ${roomCode}`, url: joinUrl });
                return;
            }
            await navigator.clipboard.writeText(joinUrl);
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
        } catch {
            // They closed the share sheet, or this browser won't let us copy: the code's still on screen
        }
    };

    return (
        <>
            <div className="page-container" data-gt-ad-spot="lobby">
                <Card className="main-card">
                    <Card.Header className="main-card-header">{title}</Card.Header>
                    <Card.Body className="p-3">
                        <div className={`tw-picture tw-picture-${game}`} aria-hidden="true">{Picture && <Picture />}</div>

                        <div className="tw-invite">
                            <div className="tw-invite-code">
                                <div className="tw-label">Room code</div>
                                <div className="tw-code">{roomCode}</div>
                                <button type="button" className="tw-share" onClick={handleInvite}>
                                    {copied ? 'Link copied' : 'Invite friends'}
                                </button>
                            </div>
                            <div className="tw-qr">
                                <QRCodeSVG value={joinUrl} size={104} level="M" fgColor="#014eb6" />
                                <div className="tw-qr-label">Scan to join</div>
                            </div>
                        </div>
                        <p className="tw-type">No camera? Go to <strong>{JOIN_ADDRESS}</strong> and enter <strong>{roomCode}</strong></p>

                        <div className="tw-label text-start mb-2">
                            Players <span className="tw-count">{players.length}</span>
                        </div>
                        <div className="tw-players">
                            {players.map((p) => (
                                <div key={p.id} className={`tw-player ${p.id === meId ? 'is-me' : ''}`}>
                                    <Avatar id={p.avatar} name={p.name} size={30} />
                                    <span className="tw-player-name">{p.name}{p.id === meId ? ' (you)' : ''}</span>
                                    {p.isBot && <BotTag />}
                                    {p.isBot && onRemoveBot && (
                                        <button type="button" className="gt-bot-remove" onClick={() => onRemoveBot(p.id)} aria-label={`Remove ${p.name}`}>✕</button>
                                    )}
                                </div>
                            ))}
                        </div>
                        {onAddBot && <div className="text-start"><AddBotButton bots={botsOf(players)} onAdd={onAddBot} canAdd={canAddBot} /></div>}

                        {children}

                        {status && (
                            <div className="tw-status">
                                <Spinner animation="grow" size="sm" variant="primary" />
                                <span>{status}</span>
                            </div>
                        )}

                        {onStart && (
                            <Button
                                variant={canStart ? 'primary' : 'secondary'}
                                size="lg"
                                className={`w-100 fw-bold mt-3 ${canStart ? 'gt-btn-glossy' : ''}`}
                                disabled={!canStart}
                                onClick={onStart}
                            >
                                {canStart ? startLabel : startDisabledLabel}
                            </Button>
                        )}
                    </Card.Body>
                </Card>
            </div>
        </>
    );
}

// --- Each game's picture, on the same blue (300 × 92) ---

function TriviaPicture() {
    // Three contestants' buzzers, lighting up in turn under the questions floating by
    const colors = ['#ff6b6b', '#ffd23f', '#4dd97a'];
    return (
        <svg viewBox="0 0 300 92">
            {[[52, 34, 0], [150, 26, 1], [248, 34, 2]].map(([x, y, i]) => (
                <text key={x} className={`tw-float tw-delay-${i}`} x={x} y={y} textAnchor="middle" fontSize="28" fontWeight="900" fill="#fff" opacity="0.92" fontFamily="system-ui, sans-serif">?</text>
            ))}
            {colors.map((color, i) => {
                const x = 60 + i * 90;
                return (
                    <g key={color}>
                        <rect x={x - 28} y={68} width={56} height={18} rx={5} fill="#16245e" />
                        <ellipse className={`tw-buzz tw-delay-${i}`} cx={x} cy={64} rx={22} ry={10} fill={color} stroke="#fff" strokeWidth={2} />
                    </g>
                );
            })}
        </svg>
    );
}

function Prompt2Picture() {
    // A hand of cards fanning out, with a blank to fill in
    const cards = [[-22, 96, 0], [-7, 128, 1], [7, 160, 2], [22, 192, 3]];
    return (
        <svg viewBox="0 0 300 92">
            {cards.map(([tilt, x, i]) => (
                <g key={x} className={`tw-card tw-delay-${i}`} style={{ transformOrigin: `${x + 6}px 112px` }}>
                    <g transform={`rotate(${tilt} ${x + 6} 112)`}>
                        <rect x={x - 18} y={14} width={48} height={70} rx={6} fill={i === 3 ? '#ffd23f' : '#fff'} stroke="#16245e" strokeWidth={2} />
                        <path d={`M ${x - 10} 30 H ${x + 22} M ${x - 10} 40 H ${x + 14}`} stroke="#3a53c4" strokeWidth={3} strokeLinecap="round" />
                        <path d={`M ${x - 10} 54 H ${x + 22}`} stroke="#e5484d" strokeWidth={3} strokeDasharray="4 3" />
                    </g>
                </g>
            ))}
        </svg>
    );
}

function ListopiaPicture() {
    // Answers on a list, one crossed out for matching someone else's
    const rows = [28, 46, 64];
    return (
        <svg viewBox="0 0 300 92">
            <rect x={76} y={8} width={148} height={78} rx={8} fill="#fff" stroke="#16245e" strokeWidth={2} />
            <rect x={132} y={3} width={36} height={11} rx={3} fill="#ffd23f" stroke="#16245e" strokeWidth={2} />
            {rows.map((y, i) => (
                <g key={y}>
                    <circle cx={94} cy={y} r={5} fill={i === 1 ? '#e5484d' : '#2ea866'} />
                    <rect x={108} y={y - 3} width={i === 2 ? 70 : 96} height={6} rx={3} fill="#93a7f0" />
                </g>
            ))}
            <path className="tw-strike" d="M 104 46 H 208" stroke="#e5484d" strokeWidth={4} strokeLinecap="round" pathLength="1" />
        </svg>
    );
}

function TicTacToePicture() {
    // Marks going down on the board, one after another, over and over
    const x = (cx, cy) => `M ${cx - 9} ${cy - 9} L ${cx + 9} ${cy + 9} M ${cx + 9} ${cy - 9} L ${cx - 9} ${cy + 9}`;
    return (
        <svg viewBox="0 0 300 92">
            <path d="M 128 8 V 84 M 172 8 V 84 M 102 32 H 198 M 102 60 H 198" stroke="#fff" strokeWidth={5} strokeLinecap="round" />
            <path className="tw-mark tw-delay-0" d={x(116, 20)} stroke="#2de2ff" strokeWidth={6} strokeLinecap="round" pathLength="1" fill="none" />
            <circle className="tw-mark tw-delay-1" cx={150} cy={46} r={10} stroke="#2de2ff" strokeWidth={6} fill="none" pathLength="1" />
            <path className="tw-mark tw-delay-2" d={x(184, 20)} stroke="#2de2ff" strokeWidth={6} strokeLinecap="round" pathLength="1" fill="none" />
            <circle className="tw-mark tw-delay-3" cx={116} cy={72} r={10} stroke="#2de2ff" strokeWidth={6} fill="none" pathLength="1" />
        </svg>
    );
}

function WordWeavePicture() {
    // Two rows of letter tiles, and a thread weaving W-E-A-V-E through them, over and over
    const rows = ['WTANELS', 'PERVOIK'];
    const centre = (col, row) => [59 + col * 30, 25 + row * 36];
    const thread = [[0, 0], [1, 1], [2, 0], [3, 1], [4, 0]].map(([c, r]) => centre(c, r).join(',')).join(' ');
    return (
        <svg viewBox="0 0 300 92">
            {rows.map((letters, row) => letters.split('').map((letter, col) => {
                const [x, y] = centre(col, row);
                return (
                    <g key={`${col}-${row}`}>
                        <rect x={x - 13} y={y - 13} width={26} height={26} rx={6} fill="#fbf4e6" stroke="#16245e" strokeWidth={2} />
                        <text x={x} y={y + 6} textAnchor="middle" fontSize="16" fontWeight="900" fill="#2b1745" fontFamily="system-ui, sans-serif">{letter}</text>
                    </g>
                );
            }))}
            <polyline className="tw-mark" points={thread} fill="none" stroke="#ff6b3d" strokeWidth={6} strokeLinecap="round" strokeLinejoin="round" opacity="0.8" pathLength="1" />
        </svg>
    );
}

function DiceCastPicture() {
    // Five dice on a strip of felt, hopping one after another, over and over
    const pips = {
        1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, -1], [-1, 1], [1, 1]],
        5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], 6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]],
    };
    const faces = [6, 3, 5, 2, 4];
    return (
        <svg viewBox="0 0 300 92">
            <rect x={14} y={58} width={272} height={28} rx={14} fill="#5a1428" stroke="#ffc23d" strokeWidth={2} />
            {faces.map((face, i) => {
                const x = 46 + i * 52;
                return (
                    <g key={x} className="tw-hop" style={{ animationDelay: `${i * 0.18}s` }}>
                        <g transform={`rotate(${[-8, 6, -4, 10, -6][i]} ${x} 46)`}>
                            <rect x={x - 19} y={27} width={38} height={38} rx={8} fill="#fffaf0" stroke="#16245e" strokeWidth={2} />
                            {pips[face].map(([dx, dy]) => <circle key={`${dx}${dy}`} cx={x + dx * 10} cy={46 + dy * 10} r={3.6} fill="#1d2350" />)}
                        </g>
                    </g>
                );
            })}
        </svg>
    );
}

function HotMicPicture() {
    // A mic handed back and forth between a coral speech bubble and a teal one, over and over
    return (
        <svg viewBox="0 0 300 92">
            <path d="M 22 18 h 70 a 10 10 0 0 1 10 10 v 26 a 10 10 0 0 1 -10 10 h -44 l -14 12 v -12 h -12 a 10 10 0 0 1 -10 -10 v -26 a 10 10 0 0 1 10 -10 z" fill="#ff6b57" stroke="#16245e" strokeWidth={2} />
            <path d="M 278 18 h -70 a 10 10 0 0 0 -10 10 v 26 a 10 10 0 0 0 10 10 h 44 l 14 12 v -12 h 12 a 10 10 0 0 0 10 -10 v -26 a 10 10 0 0 0 -10 -10 z" fill="#14a99a" stroke="#16245e" strokeWidth={2} />
            {[46, 58, 70].map((x, i) => <circle key={x} className={`tw-float tw-delay-${i}`} cx={x} cy={41} r={4.5} fill="#fff" />)}
            {[230, 242, 254].map((x, i) => <circle key={x} className={`tw-float tw-delay-${i}`} cx={x} cy={41} r={4.5} fill="#fff" />)}
            <g className="tw-mic-pass">
                <rect x={141} y={20} width={18} height={30} rx={9} fill="#fff" stroke="#16245e" strokeWidth={2} />
                <path d="M 141 32 H 159 M 141 40 H 159" stroke="#16245e" strokeWidth={2} />
                <path d="M 134 44 a 16 16 0 0 0 32 0 M 150 60 V 70 M 142 70 H 158" fill="none" stroke="#fff" strokeWidth={3} strokeLinecap="round" />
            </g>
        </svg>
    );
}

function FakeOutPicture() {
    // Three answer cards hopping in turn under a floating disguise: two fakes, and the truth (ticked) in the middle
    const cards = [{ x: 58, text: '?' }, { x: 150, text: '' }, { x: 242, text: '?' }];
    return (
        <svg viewBox="0 0 300 92">
            <g className="tw-float" fill="none" stroke="#fff" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round">
                <circle cx={136} cy={20} r={9} />
                <circle cx={164} cy={20} r={9} />
                <path d="M145 20 H155 M127 18 L119 14 M173 18 L181 14 M150 25 Q145 34 150 37 Q155 34 150 25" />
            </g>
            {cards.map((card, i) => (
                <g key={card.x} className="tw-hop" style={{ animationDelay: `${i * 0.3}s` }}>
                    <rect x={card.x - 38} y={48} width={76} height={34} rx={9} fill={i === 1 ? '#18a865' : '#fffaf0'} stroke="#16245e" strokeWidth={2} />
                    {i === 1
                        ? <path d={`M${card.x - 10} 65 L${card.x - 3} 72 L${card.x + 11} 58`} fill="none" stroke="#fff" strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" />
                        : <text x={card.x} y={73} textAnchor="middle" fontSize={24} fontWeight={900} fill="#7b5cff">{card.text}</text>}
                </g>
            ))}
        </svg>
    );
}

const PICTURES = { trivia: TriviaPicture, prompt2: Prompt2Picture, listopia: ListopiaPicture, tictactoe: TicTacToePicture, wordweave: WordWeavePicture, dicecast: DiceCastPicture, hotmic: HotMicPicture, fakeout: FakeOutPicture };
