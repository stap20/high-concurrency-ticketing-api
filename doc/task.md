# High-Concurrency Ticketing API — Master Spec

Treat this as a strict, ordered protocol. Do not move to the next phase until the verification step passes flawlessly.

---

## Phase 1: The Bulletproof Foundation — API Design & Operations

**Goal:** Set up an enterprise-grade NestJS application that handles routing, health, and lifecycles exactly as a Kubernetes cluster expects.

* **API Versioning:** Implement URI versioning (`/api/v1/`).
* **The Health Probe:** Create a `/ready` endpoint that actively pings your PostgreSQL database and Redis instance. If either is down, return `503 Service Unavailable` with a JSON payload detailing exactly which service failed.
* **Graceful Shutdown:** Implement `app.enableShutdownHooks()`. Ensure `OnModuleDestroy` safely closes Prisma and Redis connections. Hook up `process.on('uncaughtException')` to trigger this teardown.

**Verification:**
1. Start the server. Manually stop your local Postgres container.
2. Hit `/ready`. It MUST return `503` with a JSON payload explaining the DB is down.
3. Restart Postgres. Send a `SIGTERM` signal to your Node process ID from your terminal.
4. The terminal logs MUST show the database connections closing cleanly before the process exits.

---

## Phase 2: The Flash Sale Engine — Concurrency & Databases

**Goal:** Handle massive race conditions at the database level.

* **The Domain:** Create two tables: `Event` (e.g., Taylor Swift Concert, 500 total capacity) and `Ticket` (tracks individual reservations).
* **The Endpoint:** Create `POST /api/v1/events/:id/reserve`.
* **The Lock:** You cannot use standard Prisma `update`. Implement either **Optimistic Locking** (using a `@version` field) or a raw SQL **Pessimistic Lock** (`SELECT ... FOR UPDATE`) to ensure that if 10,000 people hit this route, you do not oversell the capacity.

**Verification:**
1. Set the event capacity to `1` ticket.
2. Write a Node.js script using `Promise.all()` to fire 100 simultaneous POST requests.
3. **Pass:** Exactly 1 request gets `200 OK`. 99 requests get `409 Conflict`. The database capacity is exactly `0`.
4. **Fail:** 2 people get the ticket, or the app crashes with a `500` error.

---

## Phase 3: The Async Saga — Message Queues & Background Workers

**Goal:** Handle timeouts asynchronously so the API doesn't hang.

* **The Rule:** When a user reserves a ticket, it is put in a `PENDING` state. They have 10 minutes to pay.
* **The Queue:** Integrate **Redis BullMQ** (or RabbitMQ). When a reservation succeeds, push a `ReleaseTicketJob` to the queue with a 10-minute delay.
* **The Worker:** The worker picks up the delayed job. It checks the database:
  1. If the ticket is still `PENDING` (not paid) — delete the reservation and add `+1` back to the event capacity.
  2. If the ticket is `PAID` — do nothing.

**Verification:**
1. Reserve a ticket. Confirm the DB capacity decreases by 1.
2. Do nothing for 10 minutes.
3. Check the DB again. The capacity MUST automatically revert to its original number.

---

## Phase 4: The AWS Terraform Setup — Infrastructure as Code

**Goal:** Stop clicking in UI dashboards. Write code to build servers.

* **The Tool:** Install Terraform. Create an AWS Free Tier account.
* **The Script:** Write a `main.tf` file that provisions:
  1. A VPC (Virtual Private Cloud).
  2. An RDS PostgreSQL instance in a private subnet.
  3. An ECS (Elastic Container Service) cluster using Fargate to run your Docker container.
  4. An Application Load Balancer (ALB) to route traffic to ECS.

**Verification:**
1. Run `terraform apply`.
2. Take the Load Balancer URL and hit `/ready` from your browser. It must return `200 OK`.
3. Run `terraform destroy`. If your AWS console is completely empty, you pass.

---

## Phase 5: Zero-Downtime Deployment — CI/CD Pipelines

**Goal:** Automate the rollout and prove you won't drop user traffic during an update.

* **The Tool:** GitHub Actions.
* **The Pipeline:** On push to `main`, the pipeline must:
  1. Run `npm run test`.
  2. Build a Docker image and push it to AWS ECR.
  3. Update the ECS service with the new image.
* **The Crux:** Configure ECS for a Rolling Update. AWS must spin up v2, wait for `/ready` to return `200`, and only then kill v1.

**Verification:**
1. Trigger a deployment.
2. While it runs, execute a script that curls your API every 0.5 seconds.
3. If you see a single `502 Bad Gateway` or `Connection Refused`, you fail. The API must seamlessly transition from v1 to v2.

---

## Phase 6: The Ultimate Stress Test — Performance Engineering

**Goal:** Expose bottlenecks using observability and artificial traffic.

* **The Load Test:** Write a **k6** script that simulates 2,000 virtual users hitting the `reserve` endpoint constantly for 60 seconds.
* **The Observability:** Integrate `prom-client` in NestJS to expose a `/metrics` endpoint. Run Prometheus and Grafana locally via Docker to scrape those metrics.
* **The Dashboard:** Build a Grafana dashboard showing HTTP Request Duration (Latency) and HTTP Status Codes.

**Verification:**
1. Run the k6 script against your AWS architecture.
2. Observe your Grafana dashboard.
3. **Pass:** Errors are `409 Conflict` (tickets sold out).
4. **Fail:** Errors are `500 Internal Server Error` (PostgreSQL ran out of connections) or `504 Gateway Timeout` (Event Loop starved). If you fail, go back to Phase 2, implement connection pooling, and test again.
