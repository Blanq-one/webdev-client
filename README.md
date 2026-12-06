# Kambaz Pazza (CS 5610 Final Project)

Piazza-style Q&A built into each Kambaz course.

Live app: https://webdev-client-git-pazza-krish31.vercel.app
API: https://kambaz-pazza-api.onrender.com
API repo: https://github.com/Blanq-one/webdev-server/tree/pazza

Note: the API runs on a free Render instance and sleeps when idle.
Open https://kambaz-pazza-api.onrender.com/health first and wait for {"ok":true}
(up to a minute), then sign in.

## Demo accounts (CS1234)
Password for all accounts: Krish_pazza@12345

| Username  | Role                |
|-----------|---------------------|
| cristiano | Faculty (instructor)|
| tony      | Student             |
| bruce     | Student             |
| natasha   | TA (treated as Student) |
| tom       | TA (treated as Student) |

New sign-ups are always Students and are not enrolled in any course.

## How to try it
1. Sign in, open CS1234, click Pazza in the course sidebar.
2. Q&A tab: post list (grouped Today / Yesterday / Last Week / weekly), search,
   folder filter, New Post, Class at a Glance when no post is selected.
3. Manage Class tab (Faculty only, URL protected): Manage Folders with add,
   rename, delete, and bulk delete. Defaults include logistics.
4. Post view: Student and Instructor answers (role-gated), follow-up discussion
   with replies and Resolved/Unresolved, Edit/Actions for the author and Faculty.

## Notes
- Each course has its own posts, folders, answers and follow-ups.
- Private posts ("Select individuals") are visible only to the author,
  recipients and Faculty.
- A TA is treated as a Student; only Faculty gets instructor powers.
- Response counts in Class at a Glance count answers only, not follow-ups.
- Older posts are grouped into rolling 7-day weeks counted back from 8 days ago.

## Stack
Next.js (App Router), React, Tailwind, Zustand, Node/Express, MongoDB/Mongoose,
express-session (stored in MongoDB), Tiptap editor, DOMPurify.
