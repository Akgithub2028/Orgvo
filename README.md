<div align="center">

# Orgvo

**Ask a question. See the evidence. Keep the decision.**

Orgvo gives your team one place to ask about past work, open the original sources, and turn approved decisions into searchable shared memory. Use it in the web workspace or directly in Slack.

[Explore the demo](#experience-orgvo) · [Run Orgvo](#run-your-own-workspace) · [Connect your sources](docs/connectors.md)

</div>

![Orgvo product preview with its shared-memory workspace](docs/media/landing.png)

## Experience Orgvo

The Redwood Inference demo follows a practical question through the product: **What did we decide about the canary rollout?** Follow the recorded search as it runs, read the answer, and open a citation to see the original conversation beside it.

| Ask about a decision | Open the evidence |
| --- | --- |
| [![Orgvo answering the canary rollout question with citations](docs/media/chat.png)](docs/media/chat.png) | [![The cited Slack conversation open next to the answer](docs/media/document.png)](docs/media/document.png) |

These screenshots show the recorded Redwood demo running locally in Firefox. Redwood is a sample workspace with 511,962 documents from the EnterpriseRAG-Bench corpus. [Explore the dataset](https://huggingface.co/datasets/onyx-dot-app/EnterpriseRAG-Bench)

## One workspace for answers and decisions

| Workflow | What your team can do |
| --- | --- |
| **Ask and verify** | Ask about a rollout, incident, or customer decision. Follow the search steps and open cited messages, tickets, and documents alongside the answer. |
| **Keep what the team decides** | Propose a note in Orgvo or Slack. An admin can approve it for everyone to search, with a record of who approved it and where it came from. |
| **Bring your sources** | Sync Slack, upload files in the workspace, or index a folder of Markdown, text, PDF, and Word documents. [Connector guide](docs/connectors.md) |
| **Work in Slack** | Mention Orgvo or send it a DM. Watch its search progress and review memory proposals from the thread. Optional proactive replies run under an hourly budget. [Slack setup](docs/slack.md) |
| **Find the right person** | Ask who owns a decision or who to talk to. Orgvo builds a people directory from the indexed material. |
| **Share the index with agents** | Use MCP to search, read documents, find people, and propose memories from other clients. [Architecture](docs/architecture.md) |

## Run your own workspace

Orgvo is open source and self-hosted. The full stack requires Docker Compose, about 6 GB of RAM for Docker, about 40 GB of free disk, and an NVIDIA GPU with at least 3 GB of free VRAM.

```bash
git clone https://github.com/Akgithub2028/Orgvo.git orgvo
cd orgvo
cp .env.example .env
docker compose up -d
docker compose run --rm api codex login --device-auth
docker compose run --rm api orgvo demo
```

Open **http://localhost:3000** and pick a Redwood teammate. Choose Monica Patel or Vivek Kulkarni to try approving shared memories. The demo command loads the 9.1 GB prebuilt index.

Codex CLI is the default answer runtime. You can also configure an OpenAI-compatible endpoint in Settings and skip the device login. See the model guide for provider validation status. [Quickstart and troubleshooting](docs/quickstart.md) · [Model setup](docs/models.md) · [Demo index](https://huggingface.co/datasets/LatencySlaYer/orgvo-redwood-index)

## Evaluation and release scope

Orgvo scored **81.8** on the 150 development questions in EnterpriseRAG-Bench using Codex at medium effort and the benchmark's judging harness. Retrieval found a labeled source in the top ten for **73.4%** of the 141 development questions with source labels. [Benchmark methodology and results](docs/benchmark.md)

The current release supports one English-language workspace and one active question at a time. The demo identity picker grants access as the selected user, so keep the deployment on localhost. The full stack was tested on Windows 11 with Docker Desktop and an RTX 3050 laptop GPU.

## License and credits

Orgvo is available under the [MIT License](LICENSE). Redwood Inference comes from [Onyx’s EnterpriseRAG-Bench](https://github.com/onyx-dot-app/EnterpriseRAG-Bench) benchmark. Search uses [Qwen3-Embedding-0.6B](https://huggingface.co/Qwen/Qwen3-Embedding-0.6B) and [Qwen3-Reranker-0.6B](https://huggingface.co/Qwen/Qwen3-Reranker-0.6B).
