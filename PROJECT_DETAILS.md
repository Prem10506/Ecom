# Project Technical Details

This document provides a detailed overview of the programming languages and technologies used in the **premproject**.

## 1. Programming & Markup Languages

### JavaScript (ES6+)
- **Role:** Primary logic language.
- **Frontend:** Used for UI interactivity, Supabase integration, and animations (via GSAP). Key files: `src/main.js`, `src/admin.js`.
- **Backend:** Used with Node.js and Express to handle server-side logic and API integrations (e.g., Stripe). Key file: `server.js`.
- **Module System:** Uses ES Modules (`"type": "module"` in `package.json`).

### HTML5
- **Role:** Content Structure.
- **Usage:** Provides the foundational structure for the web application's pages.
- **Key Files:** `index.html`, `admin.html`.

### CSS3
- **Role:** Visual Styling.
- **Usage:** Used for layout, typography, and visual aesthetics of the application.
- **Key File:** `src/style.css`.

### JSON
- **Role:** Configuration.
- **Usage:** Defines project dependencies, scripts, and metadata.
- **Key Files:** `package.json`, `package-lock.json`.

### Markdown
- **Role:** Documentation.
- **Usage:** Used for explaining the project and its setup.
- **Key File:** `README.md`.

---

## 2. Core Technologies & Frameworks

- **Vite:** The build tool and development server used for a fast frontend experience.
- **Express.js:** A minimal and flexible Node.js web application framework used for the backend server.
- **Supabase:** Used as the Backend-as-a-Service (BaaS) for database management and authentication.
- **GSAP (GreenSock Animation Platform):** Used for creating high-performance animations in the browser.
- **Stripe:** Integrated for handling payments and financial transactions.
- **Dotenv:** Used for managing environment variables securely.
- **CORS:** Middleware for enabling Cross-Origin Resource Sharing on the server.

---

## 3. Project Structure Summary

- `/src`: Contains the main frontend assets including JavaScript logic and CSS styles.
- `/public`: Static assets served directly by the web server.
- `server.js`: The entry point for the backend Express application.
- `index.html` & `admin.html`: The main entry points for the user and admin interfaces.
