# AuraWear - E-Commerce Website

A luxury clothing e-commerce platform built with HTML, CSS, Vanilla JavaScript (Vite), and integrated with Stripe for a complete checkout experience.

## Prerequisites
Before running the project, make sure you have [Node.js](https://nodejs.org/) installed on your system.

## Installation

1. Open your terminal in the project directory.
2. Install the necessary dependencies (this includes Stripe, Express, and Vite):
   ```bash
   npm install
   ```
3. Set up your environment variables:
   * Copy the `.env.example` file to a new file named `.env`:
     ```bash
     cp .env.example .env
     ```
   * Open `.env` in a text editor and fill in your Supabase and Stripe API credentials.

## Running the Project


This project relies on two servers running simultaneously:
1. **The Frontend Server (Vite)**: Serves your website's UI (HTML, CSS, JS).
2. **The Backend Server (Node.js/Express)**: Handles secure communication with the Stripe API.

You will need **two separate terminal windows** open at the same time.

### Step 1: Start the Frontend
In your first terminal, ensure you are in the project folder and run:
```bash
npm run dev
```
*   This will start your website, typically at `http://localhost:5173`.
*   Open this URL in your web browser.

### Step 2: Start the Stripe Backend Server
Open a **new, second terminal window**, navigate to the project folder, and run:
```bash
node server.js
```
*   You should see the message: `Stripe Backend Server running on http://localhost:4242`.

## Testing the Payment System
1. Go to your frontend website in the browser (`http://localhost:5173`).
2. Add some products to your cart.
3. Open the cart drawer and click the **Checkout** button.
4. You will be seamlessly redirected to the secure Stripe Checkout page.
5. You can use any of [Stripe's Test Cards](https://stripe.com/docs/testing) to simulate a purchase. The most common test card is typing `4242` repeatedly for the card number, with any future expiration date and any CVC.
6. Upon successful payment (or cancellation), you will be redirected back to your website where an alert will notify you of the status!
