# Job Application Tracker (MERN Stack)

A full-stack, multi-user Job Application Tracker built with MongoDB, Express.js, React, and Node.js. It allows job seekers to securely create an account, log applications, track interview stages, filter by status, and manage application notes with strict per-user data isolation.

## Key Features

- **JWT Authentication & Security:** User registration and login with password hashing (`bcryptjs`) and stateless JSON Web Token (`jsonwebtoken`) verification.
- **Per-User Data Isolation:** Server-side authorization middleware ensures each user can only view, update, and delete their own job applications.
- **Full CRUD Operations:** Create new job applications, update application stages (`Applied`, `OA/Test`, `Interview`, `Offer`, `Rejected`), and delete entries.
- **Real-Time Metrics & Filtering:** Dashboard summary counters (`Total`, `Applied`, `Interview`, `Offer`), instant search by company or role, and status-based filtering.
- **Responsive Dark UI:** Clean Slate/Indigo dark-mode interface built with React.

## Tech Stack

- **Frontend:** React (Vite), JavaScript (ES6+), Fetch API
- **Backend:** Node.js, Express.js
- **Database:** MongoDB, Mongoose ODM
- **Authentication:** JSON Web Tokens (JWT), bcryptjs

## Project Structure

```text
mern-project/
├── backend/
│   ├── models/
│   │   ├── Application.js
│   │   └── User.js
│   ├── .env
│   ├── package.json
│   └── server.js
├── src/
│   ├── App.jsx
│   └── main.jsx
├── .gitignore
├── package.json
└── README.md
## Live Demo
🔗 [job-application-tracker-mern.vercel.app](https://job-application-tracker-mern.vercel.app/)

## Author
**Arijit Gantait**
- GitHub: [@Arijittatai](https://github.com/Arijittatai)
