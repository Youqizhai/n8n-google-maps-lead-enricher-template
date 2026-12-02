# n8n Google Maps & Company Website Lead Enricher Template (Budget-Safe)

Free, ready-to-import **n8n workflow template** (`27 nodes`) that turns any list of authorized company websites — or an upstream **Google Maps Scraper Apify dataset** — into clean, CRM-ready CSV / Google Sheets rows in one lightweight run.

Powered by [**Website Contact, Email Routing & Tech Stack Enricher**](https://apify.com/siyourkid/website-lead-enricher) on Apify Store (`$0.002` per enriched domain, pure HTTP + HTML + native DNS — no headless browser or expensive residential proxies).

---

## What This Workflow Does

1. **Zero-Cost Offline Demo Built In**: Run immediately with `demo = true` using synthetic domains (no API token required) to inspect the exact 25-column CSV and Google Sheets output.
2. **Two Input Modes**:
   - `urls`: Paste company websites/domains or a single-column CSV.
   - `datasetId`: Paste an upstream Apify Dataset ID (e.g., from Google Maps Scraper) to automatically enrich every business website in it.
3. **Spend Cap & Partial-Run Guard**: Passes an explicit `maxTotalChargeUsd` budget limit to Apify and checks `OUTPUT_SUMMARY` before exporting — if a run stops early due to budget or time limits, the workflow flags `partial = true` and `stopReason` instead of silently shipping an incomplete sheet.
4. **Honest DNS Mail-Routing & Tech Signals**: Extracts public emails with RFC 7505 DNS routing states (`mx_present`, `implicit_mx`, `null_mx`, `no_mail_route`, `dns_unknown`), phones, canonical social profiles (LinkedIn company page prioritized), CMS, ad pixels (GA4, GTM, Meta, TikTok, LinkedIn), CRM tools, and `/careers` links.
5. **Safe CRM Export**: Escapes spreadsheet formula prefixes (`=`, `+`, `-`, `@`) and routes rows cleanly into `enriched`, `no_contact_found`, and `failed` review branches.

---

## Quick Start (2 Minutes)

### Step 1: Test the Offline Demo (Free)
1. Download [`workflow.json`](workflow.json) from this repository.
2. Open n8n → create a new workflow → **Import from File** → select `workflow.json`.
3. Keep **Config (Set) → `demo = true`** and click **Execute Workflow**.
4. Open **Download CSV → Binary → Download** to inspect the 25-column CRM output (compare with [`samples/expected-output.json`](samples/expected-output.json)).

### Step 2: Run Live on Your Authorized Domains
1. Create a free Apify account and open the Actor page to check pricing & default output:
   👉 **[https://apify.com/siyourkid/website-lead-enricher](https://apify.com/siyourkid/website-lead-enricher)**
2. In n8n, create one **Header Auth** credential:
   - **Name**: `Authorization`
   - **Value**: `Bearer <your_apify_api_token>`
3. Select that credential on the 4 HTTP Request nodes (never paste tokens into workflow JSON).
4. In **Config (Set)**, update:

| Config field | Description |
| :--- | :--- |
| `demo` | Switch to `false` for live runs |
| `apifyActorId` | Pre-filled with `siyourkid~website-lead-enricher` |
| `inputMode` | `urls` (paste domains) or `datasetId` (pipe Google Maps Scraper output) |
| `maxDomains` | Integer `1–100` (raise as needed after your first test) |
| `maxChargeUsd` | Positive USD budget cap passed as `maxTotalChargeUsd` (e.g., `0.10` for a 50-domain test) |
| `outputTarget` | `csv` (downloadable file) or `sheets` (connect your Google Sheets Append Row node) |

---

## Local Validation

Run the included self-check (Node >= 20, zero dependencies):

```bash
node validate-workflow.mjs
```

It verifies all 27 nodes, 33 connections, zero hardcoded secrets, budget guard enforcement, CSV formula escaping, and full 25-column schema compatibility.

---

## 中文快速开始

1. 下载本仓库的 `workflow.json`，在 n8n 中选择 **Import from File** 导入。
2. 保持 `demo = true`，直接点击运行，可在 **Download CSV** 节点免费预览 3 行合成数据的 25 列标准 CRM 表格。
3. 正式使用时：打开已上架的 Apify 工具页 [Website Contact, Email Routing & Tech Stack Enricher](https://apify.com/siyourkid/website-lead-enricher)，在 n8n 中新建 `Header Auth` 凭据（`Authorization: Bearer <你的 Apify Token>`）绑定到 4 个 HTTP 节点，填好 `urls` 或 `datasetId` 以及美元预算上限 `maxChargeUsd`，把 `demo` 改为 `false` 即可一键运行。

---

## License

MIT License.
