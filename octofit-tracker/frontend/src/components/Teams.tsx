import { useEffect, useState } from 'react';
import { getJson } from '../api/client.js';

type Team = { name: string; members: string[] };
type ApiResponse = { teams: Team[] };

export default function Teams() {
  const [loading, setLoading] = useState(true);
  const [teams, setTeams] = useState<Team[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    getJson<ApiResponse>('/api/teams')
      .then(data => {
        setTeams(data.teams);
        setError(null);
      })
      .catch(err => {
        setError('Unable to load teams');
        setTeams([]);
      })
      .finally(() => setLoading(false));
  }, []);

  return (
    <section>
      <h2 className="mb-3">Teams</h2>
      {error && <div role="alert" className="alert alert-danger">{error}</div>}
      {loading && <div role="status">Loading teams...</div>}
      {!loading && !error && teams.length === 0 && <div className="alert alert-info">No teams found.</div>}
      {!loading && !error && teams.length > 0 && (
        <ul className="list-group">
          {teams.map((team, idx) => (
            <li key={idx} className="list-group-item">
              <strong>{team.name}</strong>: {team.members.join(', ')}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
