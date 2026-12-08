# Website enquiry release runbook

## Current state
- Draft PR #175; existing website, payment methods, athlete access and CRM accounts are unchanged.
- Airtable Website Enquiries inbox exists. Use **Current Stage** (blank operator Stage means New enquiry), and automatic **Received At**. Link existing Account / Opportunity manually after checking identity. Never create an opportunity or mark payment received automatically.
- Public endpoint is disabled until explicitly configured; the website keeps its email fallback.

## Required operator configuration (never put secrets in GitHub or chat)
1. In the Cloudflare dashboard create a Turnstile managed widget for duairlineseliteacademy.com and www.duairlineseliteacademy.com. Action is website_enquiry.
2. In Airtable create a dedicated token with data.records:read and data.records:write and access only to the Du Airlines CRM base (Airtable token resource permissions are base-level; endpoint itself hardcodes the Website Enquiries table). Do not reuse the read-only control-room token.
3. In Supabase Edge Function secrets configure WEBSITE_ENQUIRY_SITE_KEY, WEBSITE_ENQUIRY_TURNSTILE_SECRET, WEBSITE_ENQUIRY_AIRTABLE_TOKEN, and a random >=32-character WEBSITE_ENQUIRY_HMAC_SECRET. Keep the HMAC secret stable across retries and releases; never log it. Set WEBSITE_ENQUIRY_ENABLED=false initially.
4. Review ops/website-enquiry-rate-gate.sql; apply after explicit release approval. Verify anon and authenticated cannot select or invoke rate-gate data; service_role can. Deploy only the new website-enquiry function with verify_jwt=false (public write-only endpoint, Turnstile enforced). Do not alter control-room-crm.
5. Enable only for approved synthetic live testing. Confirm GET config, allowed origin, rejected other origin, expired verification, server-side scope limits, rate limits, an actual Airtable record plus matching receipt, timeout/retry same receipt, and no existing account/athlete updates. Mark synthetic record QA test; never issue a payment request from it. Disable if any failure.
6. Before merge, run Commercial enquiry QA plus existing homepage/Hub/browser regression suites, verify every toolkit and legacy direct link, confirm 3/6/10 account counts in all public pages, and check mobile/desktop. Founder approves exact head commit and deployment separately.
7. After release verify the custom domain form, capture and fallback. Rollback: set WEBSITE_ENQUIRY_ENABLED=false and revert the website PR if needed. Existing CRM inbox records are retained.

## Commercial qualification
New enquiry → Contacted → Scope confirmed → Awaiting payment → Paid (manual confirmation only) or Closed / not proceeding.
Confirm availability, school identity, selected scope, named coaches, optional seats, preferred start, decision maker and agreed USD. Use email or a short WhatsApp call only if needed. Record an agreed amount and written payment request reference before Awaiting payment. No payment collection or automatic Hub activation in this release.
