import React from 'react';
import { Container, Card, Button } from 'react-bootstrap';

/**
 * 🎮 A phone's lobby on a TV game with a lobby game to play while everyone joins (Couch Cast's Avatar Attack,
 * Trivia Cast's Whack-an-Avatar, 3 Ring Circus's Dodgeball, Fake Out's Avatar Breakout,
 * Hot Mic's Hot Potato Mic, Spades' Spade Slap, Word Weave's Letter Drop, Dice Cast's Copycat, and Snake Snack
 * in Temple Town).
 * One card, the same in every game: the leader's glossy All in! attached at the top (everyone else sees who
 * they're waiting for), then the lobby game. No title: the TV says which game it is.
 *
 *   isLeader, onStart:  the leader's button
 *   startLabel:         its words ('All in!'); canStart / startDisabledLabel for a game that needs more players
 *   waitingFor:         the leader's name, for everyone else
 *   children:           anything between the button and the game (an error, Spades' seats)
 *   game:               the lobby game
 */
export default function LobbyGameCard({ isLeader, onStart, startLabel = 'All in!', canStart = true, startDisabledLabel, waitingFor, children, game }) {
    return (
        <Container className="mt-3 pb-4 d-flex justify-content-center">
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
                    {children}
                    {game}
                </Card.Body>
            </Card>
        </Container>
    );
}
