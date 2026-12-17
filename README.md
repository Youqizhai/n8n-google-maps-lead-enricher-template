# Turn authorized company websites into a CRM CSV with n8n and Apify

**Which sites need a retry?** [Download the workflow](workflow.json) and try the offline demo with three fictional domains. No API key is needed for the demo. [Preview the actual demo CSV](samples/demo-output.csv). The CSV keeps all three outcomes so you can review missing contacts separately from failed requests.

| Example | Status | Review action |
| --- | --- | --- |
| acme-robotics.example | enriched | WordPress detected. A technology tag alone counts as enrichment on a live run. |
| north-quay.example | no_contact_found | Leave contact fields empty. |
| ridge-labs.example | unreachable | Investigate the timeout before retrying. |

I maintain the [paid Apify Actor](https://apify.com/siyourkid/website-lead-enricher) used for live runs. At the 2026-12-17 rate, each enriched domain costs $0.002, even if only a technology tag was found. A separate start charge applies ($0.00005 per billed start unit). Check the pricing panel before running. Mail routing does not establish inbox deliverability.

---

## What This Workflow Does

1. **Zero-Cost Offline Demo Built In**: Run immediately with `demo = true` using synthetic domains (no API token required) to inspect the 25-column CSV or rows for a Sheets integration.
2. **Two Input Modes**:
   - `urls`: Paste company websites/domains or a single-column CSV.
   - `datasetId`: Paste an upstream Apify Dataset ID (e.g., from Google Maps Scraper) to process a bounded batch of authorized websites.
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
3. On **all four HTTP Request nodes**, switch Authentication from **None** to **Generic Credential Type → Header Auth** and select that credential. Keep tokens out of the workflow JSON.
4. In **Config (Set)**, update:

| Config field | Description |
| :--- | :--- |
| `demo` | Switch to `false` for live runs |
| `apifyActorId` | Pre-filled with `siyourkid~website-lead-enricher` |
| `inputMode` | `urls` (paste domains) or `datasetId` (pipe Google Maps Scraper output) |
| `maxDomains` | Integer `1–100` (raise as needed after your first test) |
| `maxChargeUsd` | Positive USD budget cap passed as `maxTotalChargeUsd` (e.g., `0.10` for a 10-domain test) |
| `outputTarget` | `csv` (downloadable file) or `sheets` (connect your Google Sheets Append Row node) |

---

## Local Validation

Run the included self-check (Node >= 20, zero dependencies):

```bash
node validate-workflow.mjs
```

It verifies 27 executable nodes, 8 notes, 33 connections, zero hardcoded secrets, budget guard enforcement, CSV formula escaping, and full 25-column schema compatibility.

---

## 中文快速开始

1. 下载本仓库的 `workflow.json`，在 n8n 中选择 **Import from File** 导入。
2. 保持 `demo = true`，直接点击运行，可在 **Download CSV** 节点免费预览 3 行合成数据的 25 列标准 CRM 表格。
3. 正式使用时：打开已上架的 Apify 工具页 [Website Contact & Tech Stack Enricher](https://apify.com/siyourkid/website-lead-enricher)，在 n8n 中新建 `Header Auth` 凭据（`Authorization: Bearer <你的 Apify Token>`），将认证从 None 改为 Generic Credential Type → Header Auth，再绑定到 4 个 HTTP 节点，填好 `urls` 或 `datasetId` 以及美元预算上限 `maxChargeUsd`，把 `demo` 改为 `false` 即可一键运行。

---

## Tell us about your last batch

[Open an issue](https://github.com/Youqizhai/n8n-google-maps-lead-enricher-template/issues/new) with the approximate number of sites, the step that needed manual work and whether you got all three demo rows. Keep company names, domains, tokens and customer data private.

## License

MIT License.
