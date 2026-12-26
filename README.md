# Job Portal

A job board with two kinds of user. Students search and apply for jobs. Recruiters create companies, post jobs and review applicants.

**Live demo:** https://new-jobportal.vercel.app

![Job portal home page](docs/home.png)

## Problem statement

Students need one place to find openings and see what happened to their applications. Recruiters need to manage postings and applicants without seeing or changing anyone else's.

## Key features

- Student and recruiter accounts with role-based pages
- Job search by keyword, and filters
- Applications with a pending, accepted or rejected status
- Profiles with skills and resume upload
- Company pages with logo upload
- Recruiters can only see and update applicants for jobs they posted

## Technology stack

| Area | Tools |
|---|---|
| Frontend | React, Vite, Redux Toolkit, Tailwind CSS, shadcn/ui |
| Backend | Node.js, Express |
| Database | MongoDB with Mongoose |
| Auth | JWT in an HttpOnly cookie, bcrypt |
| Files | Multer and Cloudinary |

## System architecture

```mermaid
flowchart LR
  U[React app + Redux] -->|REST with cookie| API[Express API]
  API --> M[Auth middleware] --> C[Controllers]
  C --> DB[(MongoDB)]
  C --> CL[Cloudinary]
```

## Folder structure

```
backend/
  controllers/  models/  routes/
  middlewares/  utils/  __tests__/
frontend/src/
  components/   pages, admin screens and shared UI
  hooks/        data loading
  redux/        state slices
```

## Installation

You need Node.js 22+, MongoDB and a Cloudinary account for uploads.

```bash
git clone https://github.com/anuptiwari7033/new_jobportal.git
cd new_jobportal

# backend, http://localhost:8000
cd backend
cp .env.example .env      # then fill in the values
npm install
npm run dev

# frontend, in a second terminal: http://localhost:5173
cd frontend
cp .env.example .env.local
npm install
npm run dev
```

Run the backend tests with `npm test` in `backend`. They need no database.

## Environment variables

| Name | Where | Purpose |
|---|---|---|
| `PORT` | backend | API port |
| `MONGO_URI` | backend | MongoDB connection string |
| `SECRET_KEY` | backend | Long random string that signs logins |
| `CLIENT_URL` | backend | Allowed frontend addresses, separated by commas |
| `NODE_ENV` | backend | Set to `production` when deployed, so login cookies work across sites |
| `CLOUD_NAME`, `API_KEY`, `API_SECRET` | backend | Cloudinary |
| `VITE_BACKEND_URL` | frontend | Backend address |

## API

Base path: `/api/v1`. Everything except register, login and logout needs a login.

| Method | Path | Purpose |
|---|---|---|
| POST | `/user/register`, `/user/login` | Create an account, log in |
| GET | `/user/logout` | Log out |
| POST | `/user/profile/update` | Update profile and resume |
| POST | `/company/register` | Create a company |
| GET | `/company/get`, `/company/get/:id` | List or read companies |
| PUT | `/company/update/:id` | Update your own company |
| POST | `/job/post` | Post a job |
| GET | `/job/get?keyword=`, `/job/get/:id` | Search or read jobs |
| GET | `/job/getadminjobs` | Jobs you posted |
| GET | `/application/apply/:id` | Apply for a job |
| GET | `/application/get` | Your applications |
| GET | `/application/:id/applicants` | Applicants for your job |
| POST | `/application/status/:id/update` | Accept or reject an applicant |

## Screenshots

![Sign up page](docs/signup.png)

## Future improvements

- Allow only recruiters to post jobs and create companies on the server, not just in the UI
- Use POST instead of GET for applying to a job
- Add pagination to the job list
- Limit file type and size for uploads

## Credits

Started from Surendra Kumar's job portal project, which is the first commit here. [Anup Tiwari](https://github.com/anuptiwari7033) set it up for deployment. Later changes include server-side access checks, error handling, cross-site login cookies and tests.
