# Pilot work-email mailbox proof

**Date:** 15 December 2026  
**Branch:** `cursor/pilot-work-email-otp-1a1a`  
**Roadmap item:** 214

## Goal

Let staff prove they can open a workplace email on the allowlist before discovery trust, without requiring the employer to buy SSO or Coleggo to collect exact home addresses or card details.

## Delivered

1. `POST /auth/verify-workplace/start` issues a hashed, 15-minute challenge and mock-delivers a six-digit code  
2. `POST /auth/verify-workplace` requires email + code before setting `workplaceVerified`  
3. Flutter verification and renewal screens use the two-step mailbox proof; mock mode surfaces the issued code  
4. Domain audits for `workplace_verify_code_sent` and stronger verify failure reasons  
5. Rate-limit policy for code sends (`verify-workplace-start`)  

## Trust stance

Workplace mailbox proof confirms organisation membership for safer colleague matching. It does not confirm character, driving fitness, insurance or criminal history. Exact home addresses and payment cards stay out of discovery and verification.

## Deferred

Live SES/Resend delivery (`WORK_EMAIL_VERIFY_MODE=live` fails closed). Live company IdP/FCM after human validation (roadmap item 62). Optional phone OTP remains a later identity slice.

## Proof

```bash
cd backend && npm test -- --testPathPattern='workEmailVerify|phase1.integration|phase2.integration|rateLimit'
```
