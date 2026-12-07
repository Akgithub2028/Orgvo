# Orgvo

**An open-source, self-hosted knowledge workspace for engineering teams.**

What did we decide about the rollout? Who owns the service now? Orgvo answers questions like these in a web workspace or in Slack, with citations you can open. When the team makes a decision worth keeping, an admin can approve it as a searchable note.

[See the demo](#see-orgvo-in-action) · [Run it locally](#run-orgvo-locally) · [Read the architecture](docs/architecture.md)

![Orgvo's web app showing a canary rollout answer beside the Slack thread it cites](docs/brand/after/document-1440.png)

## See Orgvo in action

In the Redwood Inference sample workspace, ask **“What did we decide about the canary rollout?”** Orgvo finds the approved rollout scope and rollback criteria, then links to the release thread so you can read the decision in context. The sample workspace ships with a prebuilt index of 511,962 documents from EnterpriseRAG-Bench.

| Workflow | What you can do |
| --- | --- |
| **Investigate a question** | Follow the search as it runs, open a source beside the answer, and ask a follow-up in the same conversation. |
| **Record a decision** | Propose a note from the web app or Slack. An admin approves or rejects it, and approved notes become searchable with a record of who approved them. [See the Memory screen](docs/media/memory.png) |
| **Connect your knowledge** | Sync new messages from Slack channels the bot joins, upload Markdown, text, PDF, and Word documents, or keep a folder indexed as files change. [Connector guide](docs/connectors.md) |
| **Work where you already are** | Mention Orgvo or send it a DM in Slack. Other agent clients can use MCP to search, read documents, look up teammates, and propose notes. [Slack setup](docs/slack.md) |

## How it works

- **Answering.** The Next.js workspace receives search activity and answers from FastAPI as server-sent events. The agent calls Orgvo’s MCP tools. The search service retrieves BM25 document matches and dense chunk matches from Qdrant, fuses their rankings, and reranks the top candidates with Qwen3.
- **Indexing.** Uploads, connector changes, and approved notes write to Postgres with a transactional outbox. A worker processes events from Redis Streams and updates Qdrant and SQLite full-text search. Failed indexing jobs can be retried from the stream.
- **Running the stack.** Docker Compose packages the web app, API, search, indexing worker, and GPU model service. GitHub Actions runs the Python and TypeScript tests, builds the web app, and validates the Compose configuration.

The search pipeline behind Orgvo was evaluated on **350 held-out EnterpriseRAG-Bench questions**. It reached **82.2% Recall@10** versus **70.2%** for BM25 on questions with labeled sources. Its combined answer score was **67.9 versus 47.7** using the same judging setup for both. [Methodology and results](docs/benchmark.md#held-out-test-run-once-config-locked-on-dev)

## Run Orgvo locally

You’ll need Docker Compose, an NVIDIA GPU with at least 3 GB of free VRAM, about 6 GB of RAM for Docker, and about 40 GB of free disk space.

```bash
git clone https://github.com/Akgithub2028/Orgvo.git orgvo
cd orgvo
cp .env.example .env
docker compose up -d
docker compose run --rm api codex login --device-auth
docker compose run --rm api orgvo demo
```

Open **http://localhost:3000**. Pick Monica Patel in the demo to try both asking a question and approving a note. The demo command downloads a 9.1 GB prebuilt index. [Quickstart and troubleshooting](docs/quickstart.md)

Codex CLI is the default answer runtime. To use an OpenAI-compatible endpoint, skip the device login and configure the endpoint in Settings. That runtime is covered by unit tests with a simulated provider. [Model setup and validation status](docs/models.md)

The current release serves one English-language workspace and processes one question at a time. The demo identity picker lets you act as any sample user, so keep the deployment on localhost.

[MIT License](LICENSE) · [EnterpriseRAG-Bench dataset](https://huggingface.co/datasets/onyx-dot-app/EnterpriseRAG-Bench)
