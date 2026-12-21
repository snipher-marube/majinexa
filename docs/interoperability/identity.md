# Institutional identity federation

**Decision for the development preview** — Keep operator-verified local Django accounts. There is no institutional sign-in button, provider connection or self-registration. No institution has supplied a verified identity configuration or agreed to manage departures, recovery and outages. Revisit this decision when a named institution can demonstrate those processes with synthetic accounts.

## Which option fits?

| Option | What it offers | What would change |
| --- | --- | --- |
| Local accounts today | Operators can provision and recover accounts without a provider connection | Operators remain responsible for verifying identity and handling departures. Institutional account suspension has no automatic effect here |
| OpenID Connect (OIDC) pilot | Staff could use a participating institution's sign-in and authentication policy | Django would need a reviewed client, identity links, session revocation and tested provider outage procedures |
| SAML-only institution | Could reuse an existing institutional sign-in service | First ask whether the institution operates a supported OIDC bridge. Otherwise assess metadata ownership, certificate rotation, persistent identifiers, logout and incident response before choosing a separate integration |

Prefer a single OIDC provider for a first isolated trial if the institution supports it. A bridge adds another operator with access to identity data. Include that operator in the privacy review. No provider or library has been selected.

## Preserve the access boundary

Today [sign-in](api.md#institutional-sessions) creates a Django session and records the local user UUID. Sessions are configured for eight hours with browser-close expiry. [Organization membership](../guide/roles.md) determines access. Someone who manages one organization can be a viewer in another.

For a future trial, require these controls.

1. An operator independently verifies the person and links a pre-existing account to one approved issuer and subject pair. Enforce uniqueness. Reject unknown pairs and conflicting links. Email, username and domain can change or be reassigned. See [OpenID Connect Core §5.7](https://openid.net/specs/openid-connect-core-1_0.html#ClaimStability).
2. Use a maintained server-side client with authorization code flow, PKCE with S256, exact HTTPS callback registration and single-use state and nonce bound to the browser session. Validate signatures, issuer, audience, nonce and expiry before accepting an identity. Restrict return destinations to approved local paths. See [RFC 9700 §2.1.1](https://www.rfc-editor.org/rfc/rfc9700.html#section-2.1.1) and [ID token validation](https://openid.net/specs/openid-connect-core-1_0.html#IDTokenValidation).
3. Issue the existing Django session only for an active linked user. Keep CSRF protection and local membership checks on every protected request. Never grant manager rights from provider groups or link accounts on first login. Keep the existing operator process for the first manager.
4. Request only the identity claims needed for sign-in. Keep provider tokens out of the browser app, offline drafts, logs and support tickets. Record link changes, denials and revocations using local references, operator identity, time and reason. Agree on retention and access before capture.

## Offboarding and recovery

Ask the institution who reports suspension, how quickly access must end and who handles a missed notification. Agree on a revocation deadline and rehearse disabling the link and invalidating affected sessions. Removing one membership must preserve unrelated authorized memberships. Provider logout and local logout need separate tests. A shared browser may retain a provider session even after Django signs out.

The current recovery command requires a usable local password. It cannot recover a federation-only account. Before any trial, document an independently verified relinking procedure, a separate emergency administrator and a way to invalidate sessions across devices. Avoid a password fallback that evades institutional authentication requirements. Review the [NIST federation guidance](https://pages.nist.gov/800-63-4/sp800-63c.html) when agreeing on account lifecycle responsibilities.

## Pilot acceptance checks

These are proposed tests. No live provider has been tested.

| Synthetic scenario | Required result |
| --- | --- |
| Reused email, changed issuer or duplicate link | Reject sign-in without creating a user or changing memberships |
| Replayed callback, expired token, wrong audience or unknown signing key | Reject before creating a session. Verify recovery after planned signing key rotation |
| Same user manages A and views B | Permit the [private transfer](standards.md#portable-register-version-1) only in A. Reject an unrelated organization |
| Departure during active sessions on two devices | Verify denial on both within the agreed deadline and record elapsed time |
| Shared tablet changes users with a draft pending | Require the intended account and prevent access to the prior user's draft or submission under a different identity |
| Provider unavailable or trial cancelled | Deny new federated sessions, disable the trial and verify independent emergency access |

Before enabling a pilot, obtain project owner approval, an institutional contact, private test configuration, a reviewed data flow and a signed-off recovery rehearsal. Keep only redacted test results in project evidence. To roll back, disable the provider, invalidate trial sessions, revoke the client registration and verify existing local access and membership history. Reconcile drafts under the original local identity. Follow the [device handover guidance](../security/privacy.md#before-device-handover).
