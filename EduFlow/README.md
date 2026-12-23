# EduFlow

A study assistant for students: courses, exams, assignments and study plans in one place.
Final project for the Software Project Management course.

## Structure

| Folder | Content |
| --- | --- |
| `frontend/` | HTML, CSS and JavaScript user interface |
| `backend/EduFlow.Api/` | ASP.NET Core Web API, Entity Framework Core, SQLite |

## Run

You need the [.NET SDK](https://dotnet.microsoft.com/download) (8 or newer).

```bash
cd backend/EduFlow.Api
dotnet run
```

Then open http://localhost:5080. The database file `eduflow.db` is created automatically.
The backend serves the frontend, so there is nothing else to start.

## API

| Method | Path | Purpose |
| --- | --- | --- |
| POST | `/api/auth/register`, `/api/auth/login`, `/api/auth/logout` | Account |
| GET, PUT | `/api/me` | Profile |
| GET, POST, PUT, DELETE | `/api/courses`, `/api/exams`, `/api/assignments`, `/api/plans` | Study data |

## Team

| Name | Role |
| --- | --- |
| Gürbüzhan Özkolay | Product Owner |
| Samet Emre Kalkır | Scrum Master |
| Arda Aslantekin | Customer Relations |
| Rakan Aldhaifi | Developer |
| Hüseyn Kazımov | Developer |
| Mustafa Said Ünal | Developer |
