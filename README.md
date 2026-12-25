# EyeROV Equipment Tracker

I have made a Full-Stack real-time equipment inventory tracker built with FastAPI, PostgreSQL, React, and WebSockets.

I used WebSockets so that if someone makes changes in one browser session including creating, editing, updating status, or deleting equipment-it is broadcasted immediately to all other connected clients without needing to refresh the page.

## Tech Stack

- **Backend:** Python 3.12, FastAPI, Async SQLAlchemy, PostgreSQL, Pydantic v2, PyJWT, Argon2 (`argon2-cffi`)
- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS
- **Infrastructure:** Docker Compose, Nginx (multi-stage frontend build), PostgreSQL 16 (`pgdata` named volume)

## Here are the steps for a Quick Start

Please make sure that Docker Desktop is running, then run:

```bash
git clone https://github.com/yashpandeyhq/eyerov-equipment-tracker.git
cd eyerov-equipment-tracker
docker compose up --build

## Demo Video
[Watch the walkthrough here](https://www.loom.com/share/ae77d675d37f45568cacca3421d37b6b)