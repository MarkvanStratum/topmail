# NovaMail — webmail starter

Deploy the repository as a Dockerfile service on Northflank, exposing HTTP port 8080 publicly over HTTPS. Add a PostgreSQL addon and inject its connection URI as DATABASE_URL. Set the environment variables in .env.example in Northflank (do not commit secrets). Tables are created at startup. Use a random inbound secret, e.g. `openssl rand -hex 32`. Secure cookies require HTTPS.

## Receive mail
Add your mail domain to Cloudflare, enable Email Routing and follow its MX/TXT instructions. Create an Email Worker using cloudflare/worker.js. Set Worker variable INBOUND_URL to https://YOUR-APP-HOST/inbound and secret INBOUND_SECRET to the same value as Northflank. Route catch-all mail to the Worker. Do not replace existing MX records on a domain already used for email without planning migration.

## Send mail
Obtain an SMTP provider explicitly permitting user-generated public webmail. Verify MAIL_DOMAIN, configure provider SPF/DKIM and DMARC according to its instructions (merge SPF records rather than creating duplicates). Set SMTP_HOST, SMTP_PORT, SMTP_USER and SMTP_PASS. Request production access if required. SMTP acceptance is not proof of final delivery. Test Northflank outbound connectivity to the provider on port 587 or 465. No provider account is included.

## Test
Set PUBLIC_SIGNUP=true only for a controlled test. Create two accounts, send to an external mailbox, reply from that mailbox, verify attachment downloads and that the second account cannot read the first account's messages. Test unknown recipients, invalid login, daily limit and mobile layout. Set PUBLIC_SIGNUP=false after testing.

## Scope and limitations
This is an untested MVP, not a production-ready public email provider. Plain-text email rendering is intentional for safety. Attachments are stored in PostgreSQL and downloaded as binary. Single recipient per send; draft editing creates a new copy; forwarding does not automatically include attachments. Folder moves and search are supported, but no IMAP/POP, MFA, automatic spam scanning, malware scanning, bounce processing, deduplication, quotas, permanent deletion, admin console, or delivery retry queue. The 20/day account limit and IP-based signup/login rate limit are preliminary safeguards, not sufficient for open registration. Before public launch implement CAPTCHA, abuse reporting and monitoring, global limits, storage quotas, recovery testing, malware filtering, backups, retention/deletion controls, privacy policy and terms, and review provider approval and legal obligations. Inbound mail can be duplicated on retry; oversized attachments may be omitted. Keep signup closed until these issues are addressed. No live deployment or end-to-end tests have been performed.

## SEO launch configuration
Set SITE_URL to the final HTTPS website origin (not the temporary Northflank hostname), SITE_NAME to your brand, and FREE_PLAN=true only if accounts really are free. Set GOOGLE_SITE_VERIFICATION to the Search Console meta verification token if using that method. Keep SEO_INDEXABLE=false and PUBLIC_SIGNUP=false during staging. After implementing the public-launch security requirements above, testing actual delivery and adding accurate operator-specific privacy and terms pages, enable both flags. Public pages then become indexable and appear in /sitemap.xml. Submit that URL in Google Search Console. Login, registration and API responses remain noindex; authentication is the actual privacy boundary. Redirect alternate hostnames to the canonical domain at your hosting edge. The seven public pages use server-rendered HTML, unique titles, descriptions, canonical URLs, social metadata and WebPage JSON-LD. No fake reviews, keyword stuffing or fabricated search-volume claims. English only; translate and add hreflang only when real localized pages exist. No ranking guarantees. Verify rendered HTML, structured data and Core Web Vitals after deployment. Existing mail implementation limitations above remain unchanged.

## International SEO and language setup
English is bundled. Generate actual translated content **before deployment** with Google Cloud Translation Basic (enable API and billing, restrict the API key). Run locally:

```sh
GOOGLE_TRANSLATE_API_KEY=your_key node scripts/translate.mjs es fr de pt nl ja ko
```

Omit language arguments to generate every language returned by the provider (billable; review pricing first). Commit the generated translations.json, never the API key. Review machine translations with native speakers before enabling indexing. Only generated languages are exposed in the selector, sitemap and hreflang. English stays at original URLs. Translated pages use /language-code/ paths. No private emails are sent to the translation API. Enable Cloudflare IP Geolocation on the web domain and set TRUST_COUNTRY_HEADER=true only if the origin is protected against direct requests and the header is trusted; otherwise browser language is used. Country mapping is a best-effort default for common countries, not an exhaustive mapping. English button remembers the choice. Browser-generated file picker text follows browser settings. Existing email security and deployment limitations remain.

## SEO and legal update
Set LEGAL_OPERATOR to the actual legal controller/operator name, LEGAL_ADDRESS to its postal address and LEGAL_EMAIL to a monitored, working contact address before public promotion. Verify retention/deletion, provider contracts, international transfer safeguards, complaint handling and the legal notices against actual operations and applicable law. The notices are drafts, not legal certification. Existing users are not marked as having accepted the new terms; new registrations record version and time. English-only translations.json was supplied; do not advertise translated pages until genuine translations are installed. SEO pages target distinct intents without ranking guarantees. Existing three-character password minimum is retained; strengthen before public promotion. Rotate exposed SMTP and inbound credentials, restarting the recipient map after rotation. Test registration, inbound delivery, admin, sitemap and legal routes after deploying.

## Password recovery
Users can optionally verify an external recovery email after registration or from the inbox. Existing users must set it up while signed in. Reset links expire after 30 minutes, are single-use, and revoke previous sessions. Existing SMTP credentials are used with no-reply@MAIL_DOMAIN; verify sender acceptance and delivery on staging. Accounts without a verified recovery email cannot be reset. Recovery pages contain no advertising scripts. Database columns are added automatically.

## Inbox advertisements
Open `/admin` using the existing administrator credentials. Create an advertisement with a title, subtitle, optional uploaded icon, plain-text copy, button label and HTTPS destination. Check Active and save to publish to all inboxes. Edit and uncheck Active to withdraw, or delete. No ads are seeded. The database table is created automatically at startup. Ads are separate from email records and do not affect mail counts. No individual ad view/click tracking or targeting is implemented.

## Microsoft Advertising conversion measurement

UET tag 187301631 loads on public landing pages and the one-time /thank-you registration confirmation after advertising measurement consent. Existing Google Ads consent choices are requested again because Microsoft is a new provider. Configure a Microsoft Destination URL conversion goal matching https://topmail.fit/thank-you, with Unique count. Do not enable enhanced conversions, automatic personal data collection or remarketing for this privacy-focused implementation. No tags are installed in the mailbox or admin interface. Verify using UET Tag Helper and a consented test registration; live attribution requires an eligible ad click.
