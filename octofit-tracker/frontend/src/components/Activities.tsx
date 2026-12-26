import { useEffect, useState } from 'react';
import { getJson } from '../api/client.js';

type Activity = { type: string; minutes: number; points: number };
type ApiResponse = { activities: Activity[] };

export default function Activities() {
  const [loading, setLoading] = useState(true);
  const [activities, setActivities] = useState<Activity[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    getJson<ApiResponse>('/api/activities')
      .then(data => {
        setActivities(data.activities);
        setError(null);
      })
      .catch(err => {
        setError('Unable to load activities');
        setActivities([]);
      })
      .finally(() => setLoading(false));
  }, []);

  return (
    <section>
      <h2 className="mb-3">Activities</h2>
      {error && <div role="alert" className="alert alert-danger">{error}</div>}
      {loading && <div role="status">Loading activities...</div>}
      {!loading && !error && activities.length === 0 && <div className="alert alert-info">No activities found.</div>}
      {!loading && !error && activities.length > 0 && (
        <ul className="list-group">
          {activities.map((activity, idx) => (
            <li key={idx} className="list-group-item">
              <span>{activity.type}</span> - <span>{activity.minutes} minutes</span> ({activity.points} points)
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
