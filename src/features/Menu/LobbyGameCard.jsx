import React from 'react';
import { Container, Card, Button } from 'react-bootstrap';
import BotControls from './BotControls.jsx';

/**
 * 🎮 A phone's lobby on a TV game with a lobby game to play while everyone joins (Couch Cast's Avatar Attack,
 * Trivia Cast's Whack-an-Avatar, 3 Ring Circus's Dodgeball, Fake Out's Avatar Breakout,
 * Spades' Spade Slap, Word Weave's Letter Drop, Dice Cast's Copycat, and Snake Snack in Temple Town and Hot Mic).
 * One card, the same in every game: the leader's glossy All in! attached at the top (everyone else sees who
 * they're waiting for), then the lobby game. No title: the TV says which game it is.
 *
 *   isLeader, onStart:  the leader's button
 *   startLabel:         its words ('All in!'); canStart / startDisabledLabel for a game that needs more players
 *   waitingFor:         the leader's name, for everyone else
 *   children:           anything between the button and the game (an error, Spades' seats)
 *   game:               the lobby game
 *   🤖 bots, onAddBot, onRemoveBot, canAddBot: the leader's computer players (BotControls.jsx); leave onAddBot out for none
 *
 * 📢 data-gt-ad-spot="lobby" tells the iPhone app's ads test build it may show a banner under the page here
 * (ios/GameTempleCast/GameTempleCast/LobbyAds.swift). Browsers and the App Store app ignore it.
 */
export default function LobbyGameCard({ isLeader, onStart, startLabel = 'All in!', canStart = true, startDisabledLabel, waitingFor, children, game, bots = [], onAddBot, onRemoveBot, canAddBot = true }) {
    return (
        <Container className="mt-3 pb-4 d-flex justify-content-center" data-gt-ad-spot="lobby">
            <Card className="gt-lobby-card text-center shadow-sm w-100 border-0">
                <Card.Body className="p-3">
                    {isLeader ? (
                        <Button variant="primary" size="lg" className="gt-btn-glossy w-100 fw-bold" disabled={!canStart} onClick={onStart}>
                            {canStart ? startLabel : startDisabledLabel || startLabel}
                        </Button>
                    ) : (
                        <div className="p-3 border border-dashed rounded bg-light text-muted fs-6">
                            Waiting for <strong>{waitingFor || 'the leader'}</strong> to start the game...
                        </div>
                    )}
                    {isLeader && onAddBot && <BotControls bots={bots} onAdd={onAddBot} onRemove={onRemoveBot} canAdd={canAddBot} />}
                    {children}
                    {game}
                </Card.Body>
            </Card>
        </Container>
    );
}
