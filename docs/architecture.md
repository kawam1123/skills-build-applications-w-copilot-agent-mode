# OctoFit Tracker architecture

OctoFit Tracker is a three-tier application for a school fitness program. The starter code includes API contracts and intentionally incomplete implementation points so you can use GitHub Copilot agent mode in a test-driven loop.

![Three-tier OctoFit architecture](../.github/images/octofit-architecture.svg)

## Tier boundaries

- **Presentation tier**: React 19, Vite, React Router, Bootstrap, and a shared API client in `octofit-tracker/frontend/src`.
- **Logic tier**: Express and TypeScript routes/services in `octofit-tracker/backend/src` expose `/api/*` behavior on port `8000`.
- **Data tier**: Mongoose models and seed data in `octofit-tracker/backend/src/models` and `src/scripts/seed.ts` persist to MongoDB on port `27017`.

## Ports and environment rules

- MongoDB: `27017`
- Express API: `8000`
- Vite frontend: `5173`
- The browser calls relative `/api` paths. Vite proxies them to `http://localhost:8000`, so the unauthenticated API port stays private in Codespaces. `VITE_API_BASE_URL` can override the base URL.

## API contract

| Capability | Method and path | Expected behavior |
| --- | --- | --- |
| Activity tracking | `GET /api/activities`, `POST /api/activities` | List and create valid activity records. POST accepts `userId`, `teamId`, `type`, and `minutes`; `userId` and `teamId` must be well-formed IDs for an existing user and team; otherwise respond with a deliberate 4xx (never a 500 from a cast error). A created activity stores the submitted `user`, `team`, `type`, and `minutes` plus computed `points` and `occurredAt`. |
| Teams | `GET /api/teams`, `POST /api/teams` | List and create teams with members. Created and listed teams keep the submitted `name` and `mascot`. Reject a team without a name with `400`. |
| Leaderboard | `GET /api/leaderboard` | Return teams ordered by the sum of their activity points, highest first. Each entry has `teamName`, `totalPoints`, and a 1-based `rank`. |
| Workout suggestions | `GET /api/workouts/suggestions/:userEmail` | Recommend workouts from recent activity patterns for the matching seeded user's email address. The first suggestion's `focus` matches that user's goal or recent activity, with a `reason` explaining why. An email with no matching user returns a deliberate 4xx (for example, `404`). |

## Implementation decisions

Record your plan here before editing code.

- Presentation tier decision: Keep React responsible for presentation and API interaction.
  - Keep routing and page composition in `octofit-tracker/frontend/src/App.tsx`.
  - Keep API URL construction and fetch error handling in `octofit-tracker/frontend/src/api/client.ts`.
  - Implement each capability component in `octofit-tracker/frontend/src/components` so it fetches its own API data and renders loading, empty, success, and API-error states.
  - Use accessible text and roles: a `role="status"` element while loading and a `role="alert"` element on failure.
  - Do not place MongoDB or Mongoose logic in the frontend. The frontend remains responsible only for presentation and API interaction.
- Logic tier decision: Keep validation and business behavior in Express services.
  - Keep Express route definitions in `octofit-tracker/backend/src/routes/api.ts` and business behavior in `octofit-tracker/backend/src/services/octofitService.ts`.
  - Validate request shapes and references in the service layer before creating records.
  - Return explicit 4xx responses for missing fields, malformed IDs, unknown users or teams, missing teams, and unknown workout users.
  - Do not return 501 responses or Cast Error-derived 500 responses for these expected client failures.
  - Aggregate leaderboard and workout data with Mongoose queries or small service helpers; do not expose data-access details through routes.
- Data tier decision: Define validated Mongoose models and maintain stable seed data.
  - Define required and reference fields in Mongoose schemas under `octofit-tracker/backend/src/models`.
  - Add required validation for User identity and goals, Team names and mascots plus a default members array, Activity references and values, and Workout focus, minutes, and difficulty.
  - Keep stable demo records in `octofit-tracker/backend/src/scripts/seed.ts`; preserve unrelated records and reconcile the seeded Mona fixture's team membership when it moves.
- Activity tracking approach: Validate references and activity values before creating records.
  - Validate `userId`, `teamId`, `type`, and `minutes` before lookup or creation.
  - Accept only well-formed ObjectIds that identify existing User and Team records.
  - Create an Activity with the submitted user/team/type/minutes, plus a positive points value and a current `occurredAt` date.
  - List activities through the existing lean Mongoose read.
- Team management approach: Validate team names and preserve team details and members.
  - Reject a team POST when `name` is missing with a deliberate `400`.
  - Preserve submitted `name` and `mascot`, and default `members` to an empty array.
  - Expose team member ObjectIds in API responses and keep team-member updates consistent with the existing seed fixtures.
- Leaderboard approach: Rank teams by their total activity points.
  - Sum each team's Activity `points`, sort descending, and assign a 1-based rank.
  - Include `teamName`, `totalPoints`, and `rank` for every returned team entry.
- Workout suggestions approach: Recommend workouts based on the matching user's fitness patterns.
  - Find the User by the email route parameter.
  - Return a deliberate 4xx for an unknown email instead of using an arbitrary fallback.
  - Use the user's fitness goal or recent activity pattern to select a matching Workout.
  - Include a meaningful `reason` for the first suggestion that mentions the goal, activity, or fitness pattern.

## Test plan

Record the commands you run and what each failure means.

- Data-tier command: `npm run test:data --prefix octofit-tracker/backend`
  - First validates Mongoose model contracts: required User fields, Team name/mascot/members behavior, Activity references and values, and Workout fields.
  - After model changes, verifies the seed creates stable representative records, preserves sentinel records, reconciles Mona's team membership, and remains idempotent on a second seed.
  - Current failure: 4 of 5 tests fail because the starter User, Team, Activity, and Workout schemas do not require the fields asserted by the contract.
- API command: `npm run test:api --prefix octofit-tracker/backend`
  - Verifies valid activity/team creation and listing, deliberate 4xx responses for invalid activity/team input, leaderboard ordering/ranks, and user-specific workout suggestions with unknown-user handling.
  - Current failures: Activity and Team POSTs return `501` from the starter service stubs; Leaderboard returns an empty list; Workout suggestions lack the required pattern-based reason and still use arbitrary fallback behavior.
- Frontend command: `npm test --prefix octofit-tracker/frontend`
  - Verifies all four routes render API data, request the Mona workout endpoint correctly, and expose loading, empty, and error states with accessible text.
  - Current failure: all 15 tests fail because the capability components use only the shared implementation-pending card and do not fetch or render API state.
- Backend build command: `npm run build --prefix octofit-tracker/backend`
  - Run after data and service implementation. A clean result verifies TypeScript and Mongoose/Express types without emitting application changes outside the code.
- Frontend build command: `npm run build --prefix octofit-tracker/frontend`
  - Run after UI implementation. A clean result verifies the React/TypeScript types and production Vite bundle.

Smallest safe implementation order:

1. Add Mongoose validation in the Data tier and run the data contract.
2. Implement and validate Activity creation/listing in the Logic tier.
3. Implement and validate Team creation/listing in the Logic tier.
4. Implement Leaderboard aggregation and ranking, then run the API contract.
5. Implement user lookup and pattern-based Workout suggestions, including unknown-email 4xx behavior.
6. Run the API contract and backend build.
7. Connect each frontend capability to the API client and implement loading, empty, success, and error states.
8. Run the frontend contract and frontend build.
