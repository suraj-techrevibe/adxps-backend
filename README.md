## ADXPS BACKEND
Restful API Node Server for ADXPS using Express & Typescript

## Prerequisites
- Node.js >= 20
- pnpm >= 10.4.1

## Getting Started

### 1. Clone the repository

```bash
git clone https://github.com/adxps/adxps-backend.git
cd adxps-backend
```

### 2. Install dependencies

```bash
pnpm install
```

### 3. Environment Configuration

This project relies on environment variables and Google Cloud credentials to function correctly. Follow the steps below to configure your environment.

#### 3.1 Create the .env File

- In the root directory of the project, locate the file named .env.example.
- Create a new file named .env in the same directory.
- Copy all contents from .env.example into the newly created .env file.
- Update the values in .env with the appropriate environment-specific variables.

#### 3.2 Configure Google Cloud Credentials

- In the Google Cloud Console, create or select a service account for this project.
- Grant the service account permission to access Google Sheets (for example, assign roles such as Editor or Google Sheets API access, depending on your security requirements).
- Generate a service account key and download it in JSON format.
- In the root directory of the project, create a file named credentials.json.
- Paste the full contents of the downloaded service account JSON file into credentials.json.

#### Important:
- Ensure the Google Sheets API is enabled for your Google Cloud project.
- The target Google Sheet must be shared with the service account’s email address to allow read/write access.

### 4. Running Server

#### 1. Development Mode
```bash
pnpm start:dev
```

Run `pnpm start:worker:dev` in a second terminal to process background jobs.

#### 2. Production Mode

First build the app using the following command
```bash
pnpm run build
```

then,
```bash
pnpm run start:prod
```

PM2 supervises `adxps-api` and `adxps-worker` separately. `GET /v1/health`
returns HTTP 503 if MongoDB or Redis fails its check.

## Validation

Run the local checks before opening a pull request:

```bash
pnpm run validate
```

This runs linting, TypeScript checks, and the integration tests. `pnpm run build`
runs the same validation automatically before compiling the application. The
deployment workflow validates once, then runs `npm run build:compile` on the
server to avoid repeating checks after validation has passed.

## Stripe

### How to test event booking locally

1. Download the Stripe CLI and log in with your Stripe account
    ```bash
    stripe login
    ```

2. Forward events to your destination
    ```bash
    stripe listen --forward-to localhost:8080/v1/stripe/webhook
    ```

3. Paste the generated secret key in .env as STRIPE_WEBHOOK_SECRET

### Reconcile Stripe event payments

Run `pnpm run reconcile:stripe` from a source checkout, or
`npm run reconcile:stripe:prod` from the active compiled release, to compare
successful Stripe event payments with bookings in MongoDB. The script reports
missing bookings, duplicates, and amount or currency mismatches as JSON and
exits with a non-zero status when it finds discrepancies.
