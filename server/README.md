
# Grade Battle API

Grade Battle is a web application where students turn their grades into cards and compete against each other in 3 vs 3 battles.

## Team

- [Nurtas Amantay](https://github.com/namantai) — project setup, Express server, middleware, frontend integration and documentation.
- [Dauren Tilek](https://github.com/DaurenTilek) — card and battle controllers, input validation.
- [Erasyl Madiuly](https://github.com/madiulyerasyl) — card model, data storage, battle logic and API routes.

## Tech Stack

- Node.js
- Express 5.3.0
- HTML, CSS and JavaScript
- REST API
- In-memory data storage

## Getting Started

Install Node.js 24 or newer and npm.

```bash
cd server
npm ci
npm run dev
```

Open http://localhost:3000 in your browser.

To start the server without watch mode:

```bash
npm start
```

The default port is 3000. It can be changed using the `PORT` environment variable.

## Project Structure

```text
server/
├── src/
│   ├── app.js
│   ├── server.js
│   ├── controllers/
│   │   └── cards.js
│   ├── models/
│   │   └── cards.js
│   ├── routes/
│   │   └── cards.js
│   └── middleware/
│       └── middleware.js
├── package.json
├── package-lock.json
└── README.md
```

- `app.js` configures Express and connects the client.
- `server.js` starts the server.
- `controllers/` handles requests and validates input.
- `models/` stores cards and calculates battle results.
- `routes/` defines API endpoints.
- `middleware/` handles logging, ID validation and errors.

## API Endpoints

Base URL: `http://localhost:3000/api`

| Method | Endpoint | Body / Query | Success | Errors |
| --- | --- | --- | --- | --- |
| GET | `/cards` | Optional `?subject=Math` | 200 | 400 |
| GET | `/cards/:id` | None | 200 | 400, 404 |
| POST | `/cards` | student, subject, score, receivedAt | 201 | 400 |
| PATCH | `/cards/:id` | subject, score | 200 | 400, 404 |
| DELETE | `/cards/:id` | None | 204 | 400, 404 |
| POST | `/battles` | first, second | 200 | 400, 404 |

## Card Example

```json
{
  "id": 1,
  "student": "Alex",
  "subject": "Math",
  "score": 85,
  "receivedAt": "2026-12-27",
  "charges": 3
}
```

The server generates the ID and sets the initial number of charges to 3.

The score must be between 0 and 100. Student and subject cannot be empty. The received date cannot be in the future.

Only `subject` and `score` can be updated.

## Example Request

Create a new card:

```bash
curl -X POST http://localhost:3000/api/cards \
  -H "Content-Type: application/json" \
  -d '{"student":"Alex","subject":"Math","score":85,"receivedAt":"2026-12-27"}'
```

Response: `201 Created`

```json
{
  "id": 1,
  "student": "Alex",
  "subject": "Math",
  "score": 85,
  "receivedAt": "2026-12-27",
  "charges": 3
}
```

Get all cards:

```bash
curl http://localhost:3000/api/cards
```

Filter cards by subject:

```bash
curl "http://localhost:3000/api/cards?subject=Math"
```

## Battle Rules

- Each player selects three cards.
- Both players must have cards from the same three subjects.
- The player with more subject wins wins the battle.
- Equal scores give no points.
- Each battle consumes one charge from every selected card.
- Cards expire seven days after the grade was received.
- Cards with zero charges cannot be used.

After creating six valid cards for two students, send their IDs:

```bash
curl -X POST http://localhost:3000/api/battles \
  -H "Content-Type: application/json" \
  -d '{"first":[1,2,3],"second":[4,5,6]}'
```

Example response:

```json
{
  "left": 2,
  "right": 1,
  "winner": "Alex"
}
```

If the battle ends in a draw, `winner` is `null`.

## Error Handling

All errors are returned in JSON format.

```json
{
  "error": "Card not found"
}
```

| Status | Description |
| --- | --- |
| 400 | Invalid request or input |
| 404 | Card or route not found |
| 500 | Internal server error |

## Current Limitations

Cards are stored in a JavaScript array and are lost when the server restarts. The project has no database or authentication.

[Back to project overview](../README.md)
