import { useEffect, useState } from 'react';
import { getJson } from '../api/client.js';

type Suggestion = { title: string; reason: string };
type ApiResponse = { suggestions: Suggestion[] };

export default function Workouts() {
  const [loading, setLoading] = useState(true);
  const [suggestions, setSuggestions] = useState<Suggestion[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    getJson<ApiResponse>('/api/workouts/suggestions/mona@example.com')
      .then(data => {
        setSuggestions(data.suggestions);
        setError(null);
      })
      .catch(err => {
        setError('Unable to load workout suggestions');
        setSuggestions([]);
      })
      .finally(() => setLoading(false));
  }, []);

  return (
    <section>
      <h2 className="mb-3">Workout suggestions</h2>
      {error && <div role="alert" className="alert alert-danger">{error}</div>}
      {loading && <div role="status">Loading suggestions...</div>}
      {!loading && !error && suggestions.length === 0 && <div className="alert alert-info">No workout suggestions available.</div>}
      {!loading && !error && suggestions.length > 0 && (
        <ul className="list-group">
          {suggestions.map((suggestion, idx) => (
            <li key={idx} className="list-group-item">
              <strong>{suggestion.title}</strong>: {suggestion.reason}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
