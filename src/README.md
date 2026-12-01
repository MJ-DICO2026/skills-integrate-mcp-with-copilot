# Mergington High School Activities API

A super simple FastAPI application that allows students to view and sign up for extracurricular activities.

## Features

- View all available extracurricular activities
- Teacher login to register or unregister students
- Public view of activities and participant lists

## Getting Started

1. Install the dependencies:

   ```
   pip install fastapi uvicorn
   ```

2. Create a teacher account. The password is stored as a salted PBKDF2 hash in
   the local `src/teachers.json` file; the password itself is never written to
   disk. The credential file is excluded from Git.

   ```
   python src/create_teacher.py
   ```

3. Run the application from the repository root:

   ```
   uvicorn src.app:app --reload
   ```

4. Open your browser and go to:
   - Activities website: http://localhost:8000
   - API documentation: http://localhost:8000/docs
   - Alternative documentation: http://localhost:8000/redoc

## API Endpoints

| Method | Endpoint                                                          | Description                                                         |
| ------ | ----------------------------------------------------------------- | ------------------------------------------------------------------- |
| GET    | `/activities`                                                     | Get all activities with their details and current participant count |
| GET    | `/auth/me`                                                        | Check whether the current browser is logged in as a teacher         |
| POST   | `/auth/login`                                                     | Log in with a teacher username and password                         |
| POST   | `/auth/logout`                                                    | Log out the current browser                                         |
| POST   | `/activities/{activity_name}/signup?email=student@mergington.edu` | Register a student (teacher login required)                         |
| DELETE | `/activities/{activity_name}/unregister?email=student@mergington.edu` | Unregister a student (teacher login required)                    |

Students can view activities and participants without logging in. Registration
and removal are enforced by the API, not just hidden in the interface. Teacher
sessions expire after eight hours and are held in memory, so a server restart
logs teachers out. When serving the site over HTTPS, set
`TEACHER_COOKIE_SECURE=true` so the session cookie is only sent over HTTPS.

## Data Model

The application uses a simple data model with meaningful identifiers:

1. **Activities** - Uses activity name as identifier:

   - Description
   - Schedule
   - Maximum number of participants allowed
   - List of student emails who are signed up

2. **Students** - Uses email as identifier:
   - Name
   - Grade level

All data is stored in memory, which means data will be reset when the server restarts.
