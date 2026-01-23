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
Create a .env file in the root directory, copy the content of .env.example and add your environment variables.

### 4. Running Server

#### 1. Development Mode
```bash
pnpm start:dev
```

#### 2. Production Mode

First build the app using the following command
```bash
pnpm run build
```

then,
```bash
pnpm run start:prod
```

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