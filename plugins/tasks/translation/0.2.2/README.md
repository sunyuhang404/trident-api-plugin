---
locale: en
translations:
  zh-CN: README.zh-CN.md
---
# Translation

Google Cloud Translation integration preview. Version 0.2.2 requires the upgraded host failure-usage and credit-label capabilities; it is not a claim that all features have passed live Google production validation.

## Channel setup

Install `translation` and create a type-61 Task Plugin channel named **Translation**, bound to this plugin. Add the model `google-translation`. The default API origin is `https://translation.googleapis.com`; the official `https://translate.googleapis.com` alias is also accepted. Non-Google origins and HTTP are rejected to protect credentials.

The channel key is the complete Google Cloud service-account JSON, as with Vertex AI. The host's existing `oauth2_jwt` implementation signs and exchanges it, caches the access token, and supplies the Bearer header. This plugin neither implements a second key exchange nor copies private keys into task state. Enable Cloud Translation, billing, and the required IAM permissions in Google Cloud. Actual API enablement, IAM and credential validity are not checked by offline tests.

The project is always the service-account project supplied by the host. The plugin fixes the Translation location to `us-central1`; clients do not send or choose a project/location. `project` and `resourceProjects` channel settings are no longer offered. `quotaProject` remains an optional billing-attribution setting, not a resource-project override. Gateway groups, channel bindings and task ownership remain host-controlled.

Cloud Storage input/output URIs require administrator-configured `storagePrefixes`, such as `gs://my-bucket/translation/`. Prefixes must end with `/`. Storage object upload/download and IAM administration are separate Google APIs, not Translation methods.

## Models and endpoints

- `POST /translation/v1/invoke`: invoke one method; synchronous results complete immediately and asynchronous results persist a task.
- `GET /translation/v1/tasks/{task_id}`: retrieve a gateway-owned task.
- `GET /translation/v1/methods`: inspect the complete method catalogue.

The catalogue is built from Google's public Discovery descriptions retrieved on December 18, 2026: 51 v3, 21 v3beta1 and 5 v2 method/verb entries. Version aliases are not distinct product capabilities. It includes text translation, language detection, supported languages, romanization, transliteration parameters, translation refinement, document and batch translation, adaptive datasets/files/sentences, glossaries/entries, training datasets/examples/models, locations and Operations. Google request and response fields are preserved, with protocol resource names expanded into the channel scope; the gateway model does not replace the Google model inside the body.

Use the version-prefixed catalogue ID in `method`, relative resource names such as `glossaries/ID`, `datasets/ID` or `models/ID` in `params`, query values in `query`, and the Google JSON request in `body`. Query arrays represent repeated parameters. Unknown methods, arbitrary URLs/headers and credential query parameters are rejected. Billable methods cannot request partial responses with `fields`, since that could remove settlement evidence.

This is an **invoke wrapper**, not the original Google REST URL surface and not a drop-in replacement for Google's SDK. Responses contain `task_id`, `status`, `data` and `billing_evidence`. Google resource and Operation names remain in `data`; gateway task IDs are used for gateway retrieval. Operation get/wait are immediate snapshots, not new billable jobs. Cancel and delete are not treated as successful completion of the original job.

Generic project/location parents are filled automatically. Model, glossary and dataset references may also use relative names in the request body or query. Matching full names are accepted for compatibility; other projects or locations are rejected, including owned Operations outside the fixed location. Project-level translation aliases are forwarded through the fixed regional endpoint.

## Invocation security boundaries

Use canonical lowerCamelCase protocol fields. Original snake_case fields and conflicting spellings are rejected before sending. Text, labels and model/glossary map keys are not rewritten; protocol references still obey project and Storage restrictions. All-empty text requests are rejected before sending instead of misbilling Google's one-character minimum as zero. Mixed empty and nonempty entries count the actual input codepoints.

Operation get/wait/cancel/delete require top-level `originTaskId`, the gateway task ID returned for the original job; do not send `params.name`. The host checks user and API Token ownership and pins the original channel. The driver uses only the host-resolved Google Operation name, with the same API version as the original task. Example: `{"method":"v3.projects.locations.operations.get","originTaskId":"GATEWAY_TASK_ID"}`. Project-wide Operation list and operations created outside the gateway are not exposed. Retrieve your task through `/translation/v1/tasks/{task_id}`.

A verified fixed-project submission can return a numeric Google project number. The plugin validates the original location and freezes the returned Operation name only for that task. It never makes the number a project alias for arbitrary future requests. Polling must use that exact frozen identity. Official multi-regional origins `https://translate-eu.googleapis.com` and `https://translate-us.googleapis.com` are accepted with HTTPS and the default port only. The plugin still enforces the same fixed resource location on these origins.

Cancellation/deletion still require explicit channel opt-in; the switch is not a substitute for user authorization. Complete billing-evidence retention before deletion is not implemented, so deletion may leave only the reservation. Do not enable deletion in production.

## Billing

Configure the plugin-specific price for `google-translation` before enabling it. No vendor prices or default charges are embedded in the plugin. API v1's `credit` unit carries the actual quantity, not money, tokens or millions of characters. Characters, pages and hours use localized display labels. Enter prices per one character, page or hour, using the same quantity scale.

| Fields | Quantity source |
| --- | --- |
| `nmt_characters`, `automl_characters` | Unicode input codepoints for synchronous text/detection; upstream translated characters for a single-family batch; XLSX is character-metered |
| `llm_input_characters`, `llm_output_characters` | Input codepoints and completed translated output; glossary/plain alternatives are not added together |
| `adaptive_input_characters`, `adaptive_output_characters` | Adaptive input and completed output codepoints |
| `romanization_characters` | Input codepoints for romanization |
| `refinement_input_characters`, `refinement_output_characters` | Source plus original translation codepoints, and refined output; configure only with a verified refinement tariff |
| `nmt_document_pages`, `automl_document_pages` | Configured synchronous reservation, or upstream `totalBillablePages` for a single-family batch |
| `training_hours` | Administrator reservation; the Translation response does not establish actual billable training hours |

Output reservation uses `outputCharacterReservation` and settles to actual output. Document, batch and training reservations must be explicitly configured and remain bounded by the host usage limit. A batch reservation includes the target-language count; Google's completed aggregate already includes it and is not multiplied again. Batch documents use `totalBillablePages` and `totalBillableCharacters`, not all translated document characters.

Canonical typed batch counters follow protobuf omitted-zero semantics; an untyped missing counter is unknown. Missing/invalid usage leaves the reservation intact. It is never converted to a fabricated zero. Synchronous documents, training, mixed-model batches and batch LLM output lack sufficient per-request evidence in the current integration and must not be advertised as exact upstream billing. The preview retains their reservation and exposes that limitation. A gateway estimate is not Google's invoice or its monthly credit/discount calculation.

## Host requirements and remaining limits

- Generic native resource invocation for original Google GET/POST/PATCH/DELETE routes and empty bodies, without treating every resource action as a task submission.
- Terminal status and billable usage must be independent: a failed/cancelled batch can have billable partial output. The upgraded host settles measured failure facts under the policy frozen at submission, without changing FAILURE to SUCCESS. Measured zero is retained; incomplete evidence retains the reservation. Old plugins and tasks keep their existing refund policy.
- Trusted document/training/per-model usage evidence, complete per-request metering verification, resource authorization/retention, and adequate document/operation response limits.

`allowPaidAsync`, `allowOperationCancellation` and `allowResourceManagement` default to false. Enable resource changes only on dedicated, appropriately restricted channels. Do not enable paid asynchronous operations or cancellation in production before end-to-end tests. The current host may also time out a long Operations.wait request. `retainResult: false` allows a large immediate response but it is not retained for later retrieval.

## Example

Send a gateway API token, not the Google credential, to the gateway:

```bash
curl https://gateway.example/translation/v1/invoke \
  -H 'Authorization: Bearer GATEWAY_TOKEN' \
  -H 'Content-Type: application/json' \
  -d '{"method":"v3.projects.locations.translateText","body":{"contents":["Hello"],"targetLanguageCode":"zh-CN","mimeType":"text/plain"}}'
```

The result's `data` is the Google response. For a pending operation, retrieve `/translation/v1/tasks/{task_id}` using the returned gateway task ID. Google errors and failed operations remain failures; cancellation does not erase already translated output.

References: [REST API](https://docs.cloud.google.com/translate/docs/reference/rest), [authentication](https://docs.cloud.google.com/translate/docs/authentication), [pricing and quantity definitions](https://cloud.google.com/translate/pricing), [batch translation](https://docs.cloud.google.com/translate/docs/advanced/batch-translation), [official protocol](https://github.com/googleapis/googleapis/blob/master/google/cloud/translate/v3/translation_service.proto). Credential handling follows TLS-only transport, no credential logging and explicit scope restrictions from the [OWASP Authentication](https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html), [Session Management](https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html) and [OAuth2](https://cheatsheetseries.owasp.org/cheatsheets/OAuth2_Cheat_Sheet.html) guidance; this is not a claim of audited ASVS compliance. Offline tests do not verify token expiry/refresh or Google IAM.

Applicable [OWASP ASVS 5.0.0](https://asvs.owasp.org/) references include V12.3.1 (encrypted service communication) and V13.3.1 (backend secret management). The plugin verifies the outbound HTTPS origin and excludes credentials from task state. Host credential storage, rotation and invalidation remain unverified; no full ASVS compliance is claimed. Canonical counter defaults follow [ProtoJSON](https://protobuf.dev/programming-guides/json/).

## Host requirements for 0.2.2

This release declares `task-failure-usage@1`, `credit-unit-label@1` and `settleFailureUsage: true`. Upgrade the host before installation; do not remove these declarations to bypass compatibility checks. Configure a plugin-specific task usage expression, not a per-call price. Native Google SDK routes and exact document/training/mixed-model metering remain outside this preview. No live Google credential was used during validation.

Operation authorization follows the server-side object ownership, deny-by-default and per-request checks in OWASP [Authorization](https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html) and [IDOR Prevention](https://cheatsheetseries.owasp.org/cheatsheets/Insecure_Direct_Object_Reference_Prevention_Cheat_Sheet.html); this is not a claim of full ASVS compliance.

## Task action compatibility

The invoke API still accepts complete Google method IDs. Only method IDs longer than 40 characters use compact internal task actions; shorter actions keep their existing values. Operation references recognize both legacy complete actions and the new compact actions. No request or pricing changes are required for this release.

Document methods still require explicit channel reservations. This release does not assume that every document has one page or invent measured usage.
