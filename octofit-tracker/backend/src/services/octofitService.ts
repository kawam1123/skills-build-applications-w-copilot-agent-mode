import { Activity, Team, User, Workout } from '../models/index.js';

export async function listActivities() {
  const activities = await Activity.find().populate('user team').lean();
  return activities.map(activity => ({
    ...activity,
    user: (activity.user as any)?._id?.toString() || activity.user,
    team: (activity.team as any)?._id?.toString() || activity.team,
  }));
}

export async function createActivity(input: unknown) {
  const data = input as Record<string, unknown>;
  
  // Map userId/teamId to user/team for API compatibility
  if (data.userId && !data.user) data.user = data.userId;
  if (data.teamId && !data.team) data.team = data.teamId;
  
  // Set defaults for optional fields
  if (!data.points && data.minutes) data.points = data.minutes;
  if (!data.occurredAt) data.occurredAt = new Date();
  
  const activity = new Activity(data);
  const error = activity.validateSync();
  if (error) {
    throw Object.assign(new Error('Activity validation failed'), { status: 400 });
  }
  
  // Verify that referenced user and team exist
  const userExists = await User.findById(activity.user);
  const teamExists = await Team.findById(activity.team);
  
  if (!userExists || !teamExists) {
    throw Object.assign(new Error('Invalid user or team reference'), { status: 400 });
  }
  
  const saved = await activity.save();
  return {
    ...saved.toObject(),
    user: saved.user.toString(),
    team: saved.team.toString(),
  };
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
