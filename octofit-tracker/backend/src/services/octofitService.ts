import { Activity, Team, User, Workout } from '../models/index.js';

export async function listActivities() {
  return Activity.find().populate('user team').lean();
}

export async function createActivity(input: unknown) {
  const data = input as Record<string, unknown>;
  const activity = new Activity(data);
  const error = activity.validateSync();
  if (error) {
    throw Object.assign(new Error('Activity validation failed'), { status: 400 });
  }
  return activity.save();
}

export async function listTeams() {
  const teams = await Team.find().populate('members').lean();
  return teams.map(team => ({
    ...team,
    members: (team.members as any[]).map(m => m._id?.toString?.() || m._id || m.toString()),
  }));
}

export async function createTeam(input: unknown) {
  const data = input as Record<string, unknown>;
  if (!data.name || !data.mascot) {
    throw Object.assign(new Error('Team validation failed'), { status: 400 });
  }
  const team = new Team(data);
  const error = team.validateSync();
  if (error) {
    throw Object.assign(new Error('Team validation failed'), { status: 400 });
  }
  return team.save();
}

export async function getLeaderboard() {
  const activities = await Activity.find().populate('team');
  const teamPoints = new Map<string, { teamName: string; totalPoints: number; teamId: string }>();
  
  for (const activity of activities) {
    const team = activity.team as any;
    const teamId = team._id.toString();
    if (!teamPoints.has(teamId)) {
      teamPoints.set(teamId, { teamName: team.name, totalPoints: 0, teamId });
    }
    const entry = teamPoints.get(teamId)!;
    entry.totalPoints += activity.points || 0;
  }
  
  const rankings = Array.from(teamPoints.values())
    .sort((a, b) => b.totalPoints - a.totalPoints)
    .map((entry, index) => ({ ...entry, rank: index + 1 }));
  
  return rankings.map(({ teamId, ...rest }) => rest);
}

export async function suggestWorkouts(userEmail: string) {
  const user = await User.findOne({ email: userEmail });
  if (!user) {
    const error = new Error('User not found');
    throw Object.assign(error, { status: 404 });
  }
  
  const userActivities = await Activity.find({ user: user._id });
  const activityTypes = new Set(userActivities.map(a => a.type));
  
  const workouts = await Workout.find({ focus: user.fitnessGoal });
  
  return workouts.map(w => ({
    title: w.title,
    focus: w.focus,
    reason: `Build ${w.focus} based on your ${Array.from(activityTypes).join(', ')} activities`,
    minutes: w.minutes,
    difficulty: w.difficulty,
  }));
}

export { User };
