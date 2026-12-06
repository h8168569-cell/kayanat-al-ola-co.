<div align="center">
<img width="1200" height="475" alt="GHBanner" src="https://ai.google.dev/static/site-assets/images/share-ais-513315318.png" />
</div>

# Run and deploy your AI Studio app

This contains everything you need to run your app locally.

View your app in AI Studio: https://ai.studio/apps/f7dbc5f0-ae08-409d-bf57-874a3a3c3d6c

## Work Board (monday-style)

The app now opens on **Work Board** (`src/components/board/`), a monday-style board over your live Firestore tasks:

- **Main table**: one coloured group per project, with sticky task names and coloured Status / Priority / Discipline cells you click to change. You can also reassign the owner, change the due date, rename a task inline, add a task at the bottom of any group, see summary bars per group, and select several rows to change them together.
- **Kanban**: drag cards between *Not started / Working on it / Stuck / Done*.
- **Calendar**: a month view of tasks by due date.
- **Chart**: totals, status by group, workload per owner, and tasks by priority and discipline.
- Search, person filter, status/priority/discipline filters, sorting, and *Group by* (project, status, priority, discipline, owner).
- Full English / Arabic (RTL) support. Every change goes through the existing handlers, so permissions, audit log and WhatsApp/e-mail assignee notifications still apply.

You can open it from the sidebar (**Work Board**) or from the project tabs. The older Tasks page is still there.

## Run Locally

**Prerequisites:**  Node.js


1. Install dependencies:
   `npm install`
2. Set the `GEMINI_API_KEY` in [.env.local](.env.local) to your Gemini API key
3. Run the app:
   `npm run dev`
