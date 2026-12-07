import React from 'react';
import { Card, Table, Button } from 'react-bootstrap';
import { useFinale, DrumrollOverlay, ChampionBanner, Fireworks, FinaleConfetti } from '../CouchCast/CouchCastFinale.jsx';

export default function Prompt2Scoreboard({ players = [], isHost }) {
  // Sort players by score descending (highest first)
  const sortedPlayers = [...players].sort((a, b) => b.score - a.score);

  // 🏆 The finale: a drum roll, then fireworks and the champion (everyone tied on the top score, if anyone scored)
  const topScore = sortedPlayers[0]?.score || 0;
  const champions = topScore > 0 ? sortedPlayers.filter((p) => p.score === topScore) : [];
  const isFinale = champions.length > 0;
  const phase = useFinale(isFinale);
  const isRevealed = isFinale && phase === 'reveal';
  // 🤝 Same score, same place: every champion is #1 with a trophy
  const rankOf = (player) => sortedPlayers.filter((p) => p.score > player.score).length + 1;

  return (
    <div className="d-flex flex-column justify-content-center align-items-center p-3">
      {isFinale && !isRevealed && <DrumrollOverlay />}
      {isRevealed && <Fireworks />}
      {isRevealed && <FinaleConfetti />}
      {isRevealed && <div className="w-100 mb-3" style={{ maxWidth: '500px' }}><ChampionBanner champions={champions} /></div>}
      <Card className="shadow-lg border-0" style={{ maxWidth: '500px', width: '100%' }}>
        <Card.Header className="main-card-header">Final Scores</Card.Header>

        <Card.Body>
          <Table hover responsive className="mt-2">
            <thead>
              <tr>
                <th>Rank</th>
                <th>Player</th>
                <th className="text-end">Score</th>
              </tr>
            </thead>
            <tbody>
              {sortedPlayers.map((player) => (
                <tr key={player.id} className={champions.includes(player) ? "table-warning fw-bold" : ""}>
                  <td>{rankOf(player)}</td>
                  <td>
                    {player.name} {champions.includes(player) ? "🏆" : ""}
                  </td>
                  <td className="text-end">{player.score}</td>
                </tr>
              ))}
            </tbody>
          </Table>
        </Card.Body>

        <Card.Footer className="text-center bg-white border-0 py-3">
          <p className="text-muted">Thanks for playing!</p>
          {isHost && (
            <Button variant="primary" size="lg" className="gt-btn-glossy w-100 fw-bold" onClick={() => window.location.reload()}>
              Play Again
            </Button>
          )}
        </Card.Footer>
      </Card>
    </div>
  );
}