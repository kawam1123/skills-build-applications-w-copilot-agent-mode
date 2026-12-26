import { useEffect, useState } from 'react';
import { getJson } from '../api/client.js';

type LeaderboardEntry = { teamName: string; totalPoints: number; rank: number };
type ApiResponse = { leaderboard: LeaderboardEntry[] };

export default function Leaderboard() {
  const [loading, setLoading] = useState(true);
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    getJson<ApiResponse>('/api/leaderboard')
      .then(data => {
        setLeaderboard(data.leaderboard);
        setError(null);
      })
      .catch(err => {
        setError('Unable to load leaderboard');
        setLeaderboard([]);
      })
      .finally(() => setLoading(false));
  }, []);

  return (
    <section>
      <h2 className="mb-3">Leaderboard</h2>
      {error && <div role="alert" className="alert alert-danger">{error}</div>}
      {loading && <div role="status">Loading leaderboard...</div>}
      {!loading && !error && leaderboard.length === 0 && <div className="alert alert-info">No leaderboard rankings available.</div>}
      {!loading && !error && leaderboard.length > 0 && (
        <ul className="list-group">
          {leaderboard.map((entry, idx) => (
            <li key={idx} className="list-group-item">
              Rank {entry.rank}: <strong>{entry.teamName}</strong> - {entry.totalPoints} points
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
