# Coleggo

**Go to work together**

Coleggo is a private workplace commuting network for verified colleagues. The everyday idea is simple: someone at your company already drives a similar route to work, and you want a reliable, greener way to share that commute.

It is **not** a public taxi marketplace, fare product or live-tracking app. The product optimises for seat fill, journey confirmation, backup coverage and trust boundaries inside an organisation. Optional peer cost-sharing may come later; marketplace driver earnings should not. See `docs/master_efficiency_roadmap.md` (Funding and money).

## Product plan (start here)

| Phase | Intent | Primary docs |
| --- | --- | --- |
| Prototype | Local Flutter vertical slice: Circles, shifts, matching, privacy | `docs/two_hour_build_plan.md`, `docs/standout_implementation_plan.md` |
| Distinctive slice | Commute Circles, confirmation, cancellation backup, reliability | `docs/plans/2026-07-15-001-feat-workplace-commuting-vertical-slice-plan.md` |
| Server P1 | Auth, Circles, journeys, server matching, jobs, reliability, metrics | `docs/phase1_execution_report.md`, `backend/README.md` |
| Workplace ops P2 | Invites, verification renewal, organiser tools, secure messaging | `docs/phase2_execution_report.md` |
| Hard reliability P3 | Audit events, SLO logs, export/retention, capacity hints, approx scoring | `docs/phase3_execution_report.md` |
| Pilot connectivity | Mock OIDC, mock push, offline journey outbox | `docs/pilot_connectivity_execution_report.md` |
| Pilot hardening | Efficiency SLIs, request expiry, incidents, validation notes | `docs/pilot_hardening_execution_report.md` |
| Pilot client parity | Flutter sync, organiser/facilitator UX, requests API | `docs/pilot_client_parity_execution_report.md` |
| Pilot observability | Crash intake, mock OTEL traces, error-budget SLO | `docs/pilot_observability_execution_report.md` |
| Pilot validation pack | Facilitator checklist, summary, markdown export | `docs/pilot_validation_pack_execution_report.md` |
| Pilot offline expand | Outbox for join/message/organiser writes | `docs/pilot_offline_expand_execution_report.md` |
| Pilot push client | Mock deliveries UI, quiet hours, test push | `docs/pilot_push_client_execution_report.md` |
| Pilot cost-share | Optional colleague share suggestion, bands, clear, offline outbox | `docs/pilot_cost_share_execution_report.md`, `docs/pilot_cost_share_bands_execution_report.md` |
| Pilot OIDC client | Flutter mock workplace SSO on verification | `docs/pilot_oidc_client_execution_report.md` |
| Pilot social OAuth | Google / Apple / Microsoft sign-in + optional link | `docs/pilot_social_oauth_execution_report.md` |
| Pilot social unlink | Unlink providers + email account bootstrap | `docs/pilot_social_unlink_execution_report.md` |
| Pilot set password | Social-only accounts can set email password | `docs/pilot_set_password_execution_report.md` |
| Pilot sign out | Settings sign out back to account screen | `docs/pilot_sign_out_execution_report.md` |
| Pilot auth invite | Keep invitation code through account create | `docs/pilot_auth_invite_execution_report.md` |
| Pilot auth validation | Social auth demo + validation tasks | `docs/pilot_auth_validation_execution_report.md` |
| Pilot domain enums | Incident status enum + Circle transitions | `docs/pilot_domain_enums_execution_report.md` |
| Pilot profile client | Worksite colleague directory (backend) | `docs/pilot_profile_client_execution_report.md` |
| Pilot workplace sync | Load workplace directory in backend mode | `docs/pilot_workplace_sync_execution_report.md` |
| Pilot match sync | Load server match rankings in backend mode | `docs/pilot_match_sync_execution_report.md` |
| Pilot worksite lookup | Resolve worksite labels from workplace repo | `docs/pilot_worksite_lookup_execution_report.md` |
| Pilot member names | Resolve colleague names from profile repo | `docs/pilot_member_names_execution_report.md` |
| Pilot request states | Commute request accept/decline transitions | `docs/pilot_request_states_execution_report.md` |
| Pilot reliability sync | Load reliability signals during backend sync | `docs/pilot_reliability_sync_execution_report.md` |
| Pilot validation severity | ValidationSeverity enum + auth checklist | `docs/pilot_validation_severity_execution_report.md` |
| Pilot request cancel | Requester cancel pending join requests | `docs/pilot_request_cancel_execution_report.md` |
| Pilot request expiry | Server-authoritative TTL and truthful `expiresAt` | `docs/pilot_request_expiry_execution_report.md` |
| Pilot moderation states | Moderation report transition guards | `docs/pilot_moderation_states_execution_report.md` |
| Pilot membership guards | Sole-organiser leave and backup demotion guards | `docs/pilot_membership_guards_execution_report.md` |
| Pilot delivery states | Message delivery transitions on moderation | `docs/pilot_delivery_states_execution_report.md` |
| Pilot organiser transfer | Hand off organiser before leave | `docs/pilot_organiser_transfer_execution_report.md` |
| Pilot category enums | Request type and incident category enums | `docs/pilot_category_enums_execution_report.md` |
| Pilot attendance states | Attendance status transition guards | `docs/pilot_attendance_states_execution_report.md` |
| Pilot area catalog | Approximate home areas via workplace API | `docs/pilot_area_catalog_execution_report.md` |
| Pilot invite client | Redeem/rotate workplace invitation codes | `docs/pilot_invite_client_execution_report.md` |
| Pilot invite rotate guard | Only Circle organisers rotate workplace codes | `docs/pilot_invite_rotate_guard_execution_report.md` |
| Pilot corridor band persist | Remember last cost-share corridor band on Circles | `docs/pilot_corridor_band_persist_execution_report.md` |
| Pilot cost-share PATCH audit | Audit cost-share changes via Circle PATCH | `docs/pilot_cost_share_patch_audit_execution_report.md` |
| Pilot job actor linkage | Facilitator actor on confirm/expiry job audits | `docs/pilot_job_actor_linkage_execution_report.md` |
| Pilot telemetry platform | Close telemetry platform strings to a Prisma enum | `docs/pilot_telemetry_platform_execution_report.md` |
| Pilot validation outcome | Close validation task outcomes to a Prisma enum | `docs/pilot_validation_outcome_execution_report.md` |
| Pilot circle create audit | Audit Circles created through migrate | `docs/pilot_circle_create_audit_execution_report.md` |
| Pilot message send audit | Audit Circle message sends without body text | `docs/pilot_message_send_audit_execution_report.md` |
| Pilot flagged message quiet | Skip peer notify when message body is auto-flagged | `docs/pilot_flagged_message_quiet_execution_report.md` |
| Pilot register audit | Audit full-profile register and OIDC account create | `docs/pilot_register_audit_execution_report.md` |
| Pilot validation device | Close validation session device to TelemetryPlatform | `docs/pilot_validation_device_execution_report.md` |
| Pilot push device audit | Audit push device register/remove without raw tokens | `docs/pilot_push_device_audit_execution_report.md` |
| Pilot validation session audit | Audit validation session create/update without free-text notes | `docs/pilot_validation_session_audit_execution_report.md` |
| Pilot legal hold API | Place/release legal holds with audit trail | `docs/pilot_legal_hold_api_execution_report.md` |
| Pilot legal hold client | Flutter place/release legal holds on privacy screen | `docs/pilot_legal_hold_client_execution_report.md` |
| Pilot legal hold guard | Only worksite Circle leads manage legal holds | `docs/pilot_legal_hold_guard_execution_report.md` |
| Pilot invite resolve audit | Audit invitation code resolve without storing the code | `docs/pilot_invite_resolve_audit_execution_report.md` |
| Pilot invite resolve limit | IP rate limit shared by redeem-invite and invite/resolve | `docs/pilot_invite_resolve_limit_execution_report.md` |
| Pilot push test audit | Audit facilitator mock push tests without body text | `docs/pilot_push_test_audit_execution_report.md` |
| Pilot invite fail audit | Audit failed invitation resolve without storing the code | `docs/pilot_invite_fail_audit_execution_report.md` |
| Pilot login guard | IP rate limit and audit for email/password sign-in | `docs/pilot_login_guard_execution_report.md` |
| Pilot refresh guard | IP rate limit and audit for refresh-token rotation | `docs/pilot_refresh_guard_execution_report.md` |
| Pilot social guard | IP rate limit and audit for social OAuth callbacks | `docs/pilot_social_guard_execution_report.md` |
| Pilot OIDC guard | IP rate limit and audit for workplace OIDC callbacks | `docs/pilot_oidc_guard_execution_report.md` |
| Pilot register fail audit | Audit failed email registration without credentials | `docs/pilot_register_fail_execution_report.md` |
| Pilot social link guard | Per-user rate limit and audit for social provider link | `docs/pilot_social_link_guard_execution_report.md` |
| Pilot set-password guard | Per-user rate limit and audit for password set/change | `docs/pilot_set_password_guard_execution_report.md` |
| Pilot verify guard | Per-user rate limit and audit for workplace verification | `docs/pilot_verify_guard_execution_report.md` |
| Pilot social unlink guard | Per-user rate limit and audit for social provider unlink | `docs/pilot_social_unlink_guard_execution_report.md` |
| Pilot auth rate diagnostics | Facilitator snapshot includes auth rate-limit policies | `docs/pilot_auth_rate_diag_execution_report.md` |
| Pilot idempotency persist | Persist idempotency keys before JSON responses | `docs/pilot_idempotency_persist_execution_report.md` |
| Pilot account guard | Per-user rate limits for account export and delete | `docs/pilot_account_guard_execution_report.md` |
| Pilot preferences guard | Per-user rate limit and audit for quiet hours preferences | `docs/pilot_preferences_guard_execution_report.md` |
| Pilot migrate guard | Per-user rate limit and audit for local profile migration | `docs/pilot_migrate_guard_execution_report.md` |
| Pilot OAuth start guard | IP rate limits for social OAuth and workplace OIDC start | `docs/pilot_oauth_start_guard_execution_report.md` |
| Pilot logout revoke | Sign out revokes refresh tokens on the server | `docs/pilot_logout_revoke_execution_report.md` |
| Pilot logout all | Sign out everywhere revokes every refresh session | `docs/pilot_logout_all_execution_report.md` |
| Pilot push device guard | Per-user rate limits for push device and test send | `docs/pilot_push_device_guard_execution_report.md` |
| Pilot jobs guard | Shared per-user rate limit for manual facilitator jobs | `docs/pilot_jobs_guard_execution_report.md` |
| Pilot legal hold limit | Per-user rate limit for legal hold place and release | `docs/pilot_legal_hold_limit_execution_report.md` |
| Pilot invite rotate limit | Per-user rate limit for workplace invitation rotation | `docs/pilot_invite_rotate_limit_execution_report.md` |
| Pilot message report limit | Per-user rate limit for message moderation reports | `docs/pilot_message_report_limit_execution_report.md` |
| Pilot moderation review limit | Per-user rate limit for moderation review and escalate | `docs/pilot_moderation_review_limit_execution_report.md` |
| Pilot incident report limit | Per-user rate limit for incident report submissions | `docs/pilot_incident_report_limit_execution_report.md` |
| Pilot incident update limit | Per-user rate limit for incident status updates | `docs/pilot_incident_update_limit_execution_report.md` |
| Pilot validation session limit | Per-user rate limit for validation session recordings | `docs/pilot_validation_session_limit_execution_report.md` |
| Pilot validation update limit | Per-user rate limit for validation session updates | `docs/pilot_validation_update_limit_execution_report.md` |
| Pilot validation export limit | Per-user rate limit for validation pack exports | `docs/pilot_validation_export_limit_execution_report.md` |
| Pilot journey cancel limit | Per-user rate limit for journey cancellations | `docs/pilot_journey_cancel_limit_execution_report.md` |
| Pilot journey backup limit | Per-user rate limit for journey backup nominations | `docs/pilot_journey_backup_limit_execution_report.md` |
| Pilot request cancel limit | Per-user rate limit for join request cancellations | `docs/pilot_request_cancel_limit_execution_report.md` |
| Pilot circle accept limit | Per-user rate limit for circle join accepts | `docs/pilot_circle_accept_limit_execution_report.md` |
| Pilot circle decline limit | Per-user rate limit for circle join declines | `docs/pilot_circle_decline_limit_execution_report.md` |
| Pilot circle leave limit | Per-user rate limit for circle leave attempts | `docs/pilot_circle_leave_limit_execution_report.md` |
| Pilot circle pause limit | Shared per-user rate limit for circle pause and resume | `docs/pilot_circle_pause_limit_execution_report.md` |
| Pilot circle settings limit | Per-user rate limit for circle settings updates | `docs/pilot_circle_settings_limit_execution_report.md` |
| Pilot cost-share apply limit | Per-user rate limit for circle cost-share apply | `docs/pilot_cost_share_apply_limit_execution_report.md` |
| Pilot backup driver limit | Per-user rate limit for circle backup driver nomination | `docs/pilot_backup_driver_limit_execution_report.md` |
| Pilot transfer organiser limit | Per-user rate limit for circle organiser transfer | `docs/pilot_transfer_organiser_limit_execution_report.md` |
| Pilot pause participation limit | Per-user rate limit for membership pause participation | `docs/pilot_pause_participation_limit_execution_report.md` |
| Pilot notification read limit | Shared per-user rate limit for notification mark-read | `docs/pilot_notif_read_limit_execution_report.md` |
| Pilot match limit | Shared per-user rate limit for match ranking and explain | `docs/pilot_match_limit_execution_report.md` |
| Pilot profiles limit | Shared per-user rate limit for colleague profile directory | `docs/pilot_profiles_limit_execution_report.md` |
| Pilot reliability limit | Shared per-user rate limit for reliability profile reads | `docs/pilot_reliability_limit_execution_report.md` |
| Pilot metrics limit | Shared per-user rate limit for facilitator metrics reads | `docs/pilot_metrics_limit_execution_report.md` |
| Pilot quiet-hours all-day | All-day quiet hours cover every UTC minute including 1439 | `docs/pilot_quiet_hours_allday_execution_report.md` |
| Pilot notification list limit | Per-user rate limit for notification inbox list | `docs/pilot_notif_list_limit_execution_report.md` |
| Pilot circles read limit | Shared per-user rate limit for circle list and detail reads | `docs/pilot_circles_read_limit_execution_report.md` |
| Pilot journeys next limit | Per-user rate limit for next journey reads | `docs/pilot_journeys_next_limit_execution_report.md` |
| Pilot requests mine limit | Per-user rate limit for request inbox reads | `docs/pilot_requests_mine_limit_execution_report.md` |
| Pilot messages read limit | Per-user rate limit for circle message inbox reads | `docs/pilot_messages_read_limit_execution_report.md` |
| Pilot incidents read limit | Per-user rate limit for incident queue reads | `docs/pilot_incidents_read_limit_execution_report.md` |
| Pilot moderation read limit | Per-user rate limit for moderation queue reads | `docs/pilot_moderation_read_limit_execution_report.md` |
| Pilot legal holds read limit | Per-user rate limit for legal hold list reads | `docs/pilot_legal_holds_read_limit_execution_report.md` |
| Pilot push read limit | Shared per-user rate limit for push provider, device and delivery reads | `docs/pilot_push_read_limit_execution_report.md` |
| Pilot auth read limit | Shared per-user rate limit for account session and preference reads | `docs/pilot_auth_read_limit_execution_report.md` |
| Pilot telemetry read limit | Shared per-user rate limit for telemetry event, trace and attestation reads | `docs/pilot_telemetry_read_limit_execution_report.md` |
| Pilot validation read limit | Shared per-user rate limit for validation checklist, session and summary reads | `docs/pilot_validation_read_limit_execution_report.md` |
| Pilot workplaces read limit | Shared per-user rate limit for workplace membership and invitation reads | `docs/pilot_workplaces_read_limit_execution_report.md` |
| Pilot jobs catalog limit | Per-user rate limit for manual job catalogue reads | `docs/pilot_jobs_catalog_limit_execution_report.md` |
| Pilot workplaces public limit | Shared per-IP rate limit for public workplace catalogue and area list | `docs/pilot_workplaces_public_limit_execution_report.md` |
| Pilot auth status limit | Shared per-IP rate limit for OIDC and social provider status reads | `docs/pilot_auth_status_limit_execution_report.md` |
| Pilot rate-limit Retry-After | Shared helper sets Retry-After on every in-process HTTP 429 | `docs/pilot_rate_limit_retry_after_execution_report.md` |
| Pilot client Retry-After | Flutter surfaces wait guidance from Retry-After on HTTP 429 | `docs/pilot_client_retry_after_execution_report.md` |
| Pilot outbox rate-limit retry | Offline outbox keeps HTTP 429 writes queued | `docs/pilot_outbox_rate_limit_execution_report.md` |
| Pilot outbox Retry-After flush | Offline outbox schedules a delayed flush after Retry-After | `docs/pilot_outbox_retry_after_execution_report.md` |
| Pilot rate-limit audit | Domain audit when join or confirmation hits HTTP 429 | `docs/pilot_rate_limit_audit_execution_report.md` |
| Pilot message rate-limit audit | Domain audit when circle message send hits HTTP 429 | `docs/pilot_message_rate_audit_execution_report.md` |
| Pilot membership rate-limit audit | Domain audit when leave, accept or decline hits HTTP 429 | `docs/pilot_membership_rate_audit_execution_report.md` |
| Pilot incident rate-limit audit | Domain audit when incident report or update hits HTTP 429 | `docs/pilot_incident_rate_audit_execution_report.md` |
| Pilot moderation rate-limit audit | Domain audit when message report or moderation review hits HTTP 429 | `docs/pilot_moderation_rate_audit_execution_report.md` |
| Pilot validation rate-limit audit | Domain audit when validation session create, update or export hits HTTP 429 | `docs/pilot_validation_rate_audit_execution_report.md` |
| Pilot journey rate-limit audit | Domain audit when journey cancel or backup nomination hits HTTP 429 | `docs/pilot_journey_rate_audit_execution_report.md` |
| Pilot circle ops rate-limit audit | Domain audit when circle pause, resume or settings update hits HTTP 429 | `docs/pilot_circle_ops_rate_audit_execution_report.md` |
| Pilot circle lead rate-limit audit | Domain audit when cost-share apply, backup driver or organiser transfer hits HTTP 429 | `docs/pilot_circle_lead_rate_audit_execution_report.md` |
| Pilot participation rate-limit audit | Domain audit when join request cancel or pause participation hits HTTP 429 | `docs/pilot_participation_rate_audit_execution_report.md` |
| Pilot notification and legal hold rate-limit audit | Domain audit when notification mark-read or legal hold change hits HTTP 429 | `docs/pilot_notif_hold_rate_audit_execution_report.md` |
| Pilot push rate-limit audit | Domain audit when push device registration or test push hits HTTP 429 | `docs/pilot_push_rate_audit_execution_report.md` |
| Pilot ops write rate-limit audit | Domain audit when invitation rotate, manual job or telemetry event hits HTTP 429 | `docs/pilot_ops_write_rate_audit_execution_report.md` |
| Pilot auth write rate-limit audit | Domain audit when authenticated auth writes hit HTTP 429 | `docs/pilot_auth_write_rate_audit_execution_report.md` |
| Pilot auth IP rate-limit audit | Domain audit when IP-keyed auth writes hit HTTP 429 | `docs/pilot_auth_ip_rate_audit_execution_report.md` |
| Pilot read rate-limit audit | Domain audit when remaining read-path HTTP 429 responses hit rate limits | `docs/pilot_read_rate_audit_execution_report.md` |
| Pilot rate-limit audit guard | Static coverage test requires audit keyPrefix on every route 429 | `docs/pilot_rate_audit_guard_execution_report.md` |
| Pilot IP rate-limit policies | Catalogue of per-IP rate-limit policies aligned with route prefixes | `docs/pilot_ip_rate_policies_execution_report.md` |
| Pilot IP rate-limit snapshot | Metrics and Flutter reliability screen show per-IP staging counters | `docs/pilot_ip_rate_snapshot_execution_report.md` |
| Pilot rate-limits demo | Facilitator script proves Retry-After and user/IP snapshots | `docs/pilot_rate_limits_demo_execution_report.md` |
| Pilot hardening Retry-After | Hardening probes assert Retry-After matches body on every 429 | `docs/pilot_hardening_retry_after_execution_report.md` |
| Pilot integration Retry-After | Phase and feature integration suites assert Retry-After on 429 | `docs/pilot_integration_retry_after_execution_report.md` |
| Pilot roadmap truth | Critical gaps mark closed pilot seams vs deferred live credentials | `docs/pilot_roadmap_truth_execution_report.md` |
| Pilot work-email OTP | Mailbox proof for staff-led workplace trust without employer SSO | `docs/pilot_work_email_otp_execution_report.md` |
| Pilot OIDC workplace trust | Workplace SSO marks verified only when IdP email matches allowlist | `docs/pilot_oidc_workplace_trust_execution_report.md` |
| Pilot match verify gate | Matching only between currently workplace-verified colleagues | `docs/pilot_match_verify_gate_execution_report.md` |
| Pilot join verify gate | Circle join blocked until workplace verification is current | `docs/pilot_join_verify_gate_execution_report.md` |
| Pilot create verify gate | Circle create via migrate blocked until workplace verification is current | `docs/pilot_create_verify_gate_execution_report.md` |
| Pilot invite verify gate | Invitation codes hidden and rotation blocked until workplace verification is current | `docs/pilot_invite_verify_gate_execution_report.md` |
| Pilot message verify gate | Circle messaging blocked until workplace verification is current | `docs/pilot_message_verify_gate_execution_report.md` |
| Pilot accept verify gate | Circle accept blocked unless organiser and joinee verification are current | `docs/pilot_accept_verify_gate_execution_report.md` |
| Pilot journey verify gate | Journey confirm and backup blocked until workplace verification is current | `docs/pilot_journey_verify_gate_execution_report.md` |
| Pilot unverified pause | Job pauses Circle memberships when workplace verification lapses | `docs/pilot_unverified_pause_execution_report.md` |
| Pilot verify resume | Renewing workplace verification resumes Circles paused for that reason | `docs/pilot_verify_resume_execution_report.md` |
| Pilot trip card | Next journey shows vehicle, agreed pickup and planned arrival times | `docs/pilot_trip_card_execution_report.md` |
| Pilot pickup ack | Verified members can acknowledge the agreed journey pickup point | `docs/pilot_pickup_ack_execution_report.md` |
| Pilot meeting places | Curated UK public pickup landmark search for Circle meeting points | `docs/pilot_meeting_places_execution_report.md` |
| Pilot world cities | Worldwide city catalogue, preferred-city map framing and city-scoped pickups | `docs/pilot_world_cities_execution_report.md` |
| Pilot journey peer pins | Journey-only opt-in approximate colleague location shares | `docs/pilot_journey_peer_pins_execution_report.md` |
| Pilot device GPS share | One-shot device location for journey pins and city detection | `docs/pilot_device_gps_share_execution_report.md` |
| Pilot city map | Embedded OpenStreetMap city view with journey peer pins | `docs/pilot_city_map_execution_report.md` |
| Pilot world places | Curated public pickups for every world-city catalogue entry | `docs/pilot_world_places_execution_report.md` |
| Pilot places densify | Neighbourhood landmarks for top commuting cities | `docs/pilot_places_densify_execution_report.md` |
| Pilot places limit | Higher city and meeting-place search limits for denser lists | `docs/pilot_places_limit_execution_report.md` |
| Pilot map pickups | Densified curated pickup pins on the embedded city map | `docs/pilot_map_pickups_execution_report.md` |
| Pilot landmark sheet | City-map pickup detail sheet with Maps and copy actions | `docs/pilot_landmark_sheet_execution_report.md` |
| Pilot map bind meeting | Set Circle meeting point from a city-map landmark | `docs/pilot_map_bind_meeting_execution_report.md` |
| Pilot map meeting highlight | Highlight bound Circle meeting point on the city map | `docs/pilot_map_meeting_highlight_execution_report.md` |
| Pilot meeting pin pulse | Brief pulse on a newly bound city-map meeting pin | `docs/pilot_meeting_pin_pulse_execution_report.md` |
| Pilot map reduced motion | Optional reduced-motion preference for city-map pin animations | `docs/pilot_map_reduced_motion_execution_report.md` |
| Pilot map pulse settle | Settle city-map camera on the meeting pin after pulse | `docs/pilot_map_pulse_settle_execution_report.md` |
| Pilot map detect city | Detect preferred city from the city map screen | `docs/pilot_map_detect_city_execution_report.md` |
| Pilot city mismatch prompt | Prompt when device location is far from the preferred city | `docs/pilot_city_mismatch_prompt_execution_report.md` |
| Pilot city mismatch dismiss | Persist city-mismatch dismiss across app restarts | `docs/pilot_city_mismatch_dismiss_execution_report.md` |
| Pilot map peer age | Show peer pin freshness age on city map chips | `docs/pilot_map_peer_age_execution_report.md` |
| Pilot map peer age refresh | Auto-refresh peer pin age labels on the city map | `docs/pilot_map_peer_age_refresh_execution_report.md` |
| Pilot map share poll | Reload journey location shares on the city map age tick | `docs/pilot_map_share_poll_execution_report.md` |
| Pilot map poll lifecycle | Pause city-map share polling while the app is backgrounded | `docs/pilot_map_poll_lifecycle_execution_report.md` |
| Pilot map poll route cover | Pause city-map share polling when another route covers the map | `docs/pilot_map_poll_route_cover_execution_report.md` |
| Pilot map poll backoff | Back off city-map share polling after rate-limit responses | `docs/pilot_map_poll_backoff_execution_report.md` |
| Pilot map poll backoff chip | Quiet chip when city-map share polling is in rate-limit backoff | `docs/pilot_map_poll_backoff_chip_execution_report.md` |
| Pilot map landmark filter | Filter curated pickup chips by landmark search on the city map | `docs/pilot_map_landmark_filter_execution_report.md` |
| Pilot map landmark filter persist | Persist the last city-map landmark filter per preferred city | `docs/pilot_map_landmark_filter_persist_execution_report.md` |
| Pilot map landmark filter fit | Fit the city-map camera to filtered landmark results | `docs/pilot_map_landmark_filter_fit_execution_report.md` |
| Pilot map landmark filter empty | Quiet empty state when the landmark filter matches nothing | `docs/pilot_map_landmark_filter_empty_execution_report.md` |
| Pilot map landmark filter clear | Clear the landmark filter from the empty-state chip | `docs/pilot_map_landmark_filter_clear_execution_report.md` |
| Pilot map landmark filter undo | Confirm landmark filter clear with a brief undo snackbar | `docs/pilot_map_landmark_filter_undo_execution_report.md` |
| Pilot map landmark suggest | Suggest curated landmark spellings when the filter misses | `docs/pilot_map_landmark_suggest_execution_report.md` |
| Pilot map landmark suggest near | Cap spelling suggestions to the nearest curated hits | `docs/pilot_map_landmark_suggest_near_execution_report.md` |
| Pilot map landmark suggest device | Prefer device location when ranking spelling suggestions | `docs/pilot_map_landmark_suggest_device_execution_report.md` |
| Pilot map landmark suggest distance | Show how far suggested landmarks are from the ranking origin | `docs/pilot_map_landmark_suggest_distance_execution_report.md` |
| Pilot map landmark suggest short | Shorten long landmark suggestion chip labels | `docs/pilot_map_landmark_suggest_short_execution_report.md` |
| Pilot map landmark suggest tooltip | Full landmark tooltip on shortened suggestion chips | `docs/pilot_map_landmark_suggest_tooltip_execution_report.md` |
| Pilot map landmark suggest fit | Fit the city-map camera when a spelling suggestion is applied | `docs/pilot_map_landmark_suggest_fit_execution_report.md` |
| Pilot map landmark suggest sheet | Open the landmark detail sheet after applying a spelling suggestion | `docs/pilot_map_landmark_suggest_sheet_execution_report.md` |
| Pilot map landmark filter sheet pause | Pause landmark filter camera fits while a detail sheet is open | `docs/pilot_map_landmark_filter_sheet_pause_execution_report.md` |
| Pilot map landmark filter sheet refit | Re-apply the landmark filter camera fit after the detail sheet closes | `docs/pilot_map_landmark_filter_sheet_refit_execution_report.md` |
| Pilot map landmark filter sheet overview | Restore the city-map overview when the filter is cleared after a detail sheet | `docs/pilot_map_landmark_filter_sheet_overview_execution_report.md` |
| Pilot map landmark sheet camera | Remember the city-map camera before opening a landmark detail sheet | `docs/pilot_map_landmark_sheet_camera_execution_report.md` |
| Pilot map landmark sheet rotation | Restore remembered city-map camera rotation after a landmark detail sheet | `docs/pilot_map_landmark_sheet_rotation_execution_report.md` |
| Pilot map landmark sheet animate | Animate restoring the remembered city-map camera after a landmark detail sheet | `docs/pilot_map_landmark_sheet_animate_execution_report.md` |
| Pilot map landmark sheet persist | Persist the remembered city-map camera across app restarts for the preferred city | `docs/pilot_map_landmark_sheet_persist_execution_report.md` |
| Pilot map camera clear city | Clear persisted city-map camera when the preferred city changes | `docs/pilot_map_camera_clear_city_execution_report.md` |
| Pilot map filter clear city | Clear the city-map landmark filter when the preferred city changes | `docs/pilot_map_filter_clear_city_execution_report.md` |
| Pilot map city clear snack | Confirm with a quiet snack when city-map local state is cleared by a preferred city change | `docs/pilot_map_city_clear_snack_execution_report.md` |
| Pilot map city clear undo | Offer undo when preferred city change clears city-map local state | `docs/pilot_map_city_clear_undo_execution_report.md` |
| Pilot map city switch undo | Undo the preferred city switch itself from the city-change confirmation snack | `docs/pilot_map_city_switch_undo_execution_report.md` |
| Pilot map city undo duration | Keep the preferred city-change Undo snack visible a little longer | `docs/pilot_map_city_undo_duration_execution_report.md` |
| Pilot map city undo copy | Mention Undo in the preferred city-change snack copy when the action is available | `docs/pilot_map_city_undo_copy_execution_report.md` |
| Pilot map city undo name | Name the previous preferred city in the Undo snack hint | `docs/pilot_map_city_undo_name_execution_report.md` |
| Pilot map city undo label | Use the previous city's full display label in the Undo snack hint | `docs/pilot_map_city_undo_label_execution_report.md` |
| Pilot map city snack label | Use the new city's full display label in the city-change snack | `docs/pilot_map_city_snack_label_execution_report.md` |
| Pilot preferred city undo tests | Verify the preferred city switch and Undo round trip with provider-level tests | `docs/pilot_preferred_city_undo_tests_execution_report.md` |
| Pilot worldwide home areas | Broad neighbourhood or town labels for any worksite, not a Birmingham-only list | `docs/pilot_worldwide_home_areas_execution_report.md` |
| Pilot global map location | Frame the map on the device anywhere in the world and follow the You pin while the map is open | `docs/pilot_global_map_location_execution_report.md` |
| Pilot same-day seat board | Today's colleague rides to the shared worksite, with seats still open | `docs/pilot_same_day_seat_board_execution_report.md` |
| Pilot return ride home | Optional ride home from the shared worksite, with its own window and seats | `docs/pilot_return_ride_home_execution_report.md` |
| Pilot multi-stop pickups | Ordered public pickup stops and a Circle seat check | `docs/pilot_multi_stop_pickups_execution_report.md` |
| Pilot meeting-place bind | Circle and trip card store curated landmark id and approx public coords | `docs/pilot_meeting_place_bind_execution_report.md` |
| Pilot driver en-route | Driver can mark heading to the agreed pickup without live GPS | `docs/pilot_driver_enroute_execution_report.md` |
| Pilot driver arrived | Driver can mark arrival at the agreed pickup without live GPS | `docs/pilot_driver_arrived_execution_report.md` |
| Pilot pickup Maps link | Open agreed public pickup landmarks in external Maps | `docs/pilot_pickup_maps_link_execution_report.md` |
| Pilot journey underway | Driver can mark the shared commute underway to worksite | `docs/pilot_journey_underway_execution_report.md` |
| Pilot arrived worksite | Driver can mark arrival at worksite without live GPS | `docs/pilot_arrived_worksite_execution_report.md` |
| Pilot worksite Maps link | Open shared worksite destination in external Maps | `docs/pilot_worksite_maps_link_execution_report.md` |
| Pilot commute directions | Open suggested pickup-to-worksite driving directions in Maps | `docs/pilot_commute_directions_execution_report.md` |
| Pilot waiting pickup | Members can mark waiting at the agreed pickup without live GPS | `docs/pilot_waiting_pickup_execution_report.md` |
| Pilot trip progress | Trip card shows ordered commute stages from manual signals | `docs/pilot_trip_progress_execution_report.md` |
| Pilot UK places expand | Broader curated UK public pickup landmarks across cities | `docs/pilot_uk_places_expand_execution_report.md` |
| Pilot vehicle details | Trip card shows colour, type and optional registration | `docs/pilot_vehicle_details_execution_report.md` |
| Pilot passenger boarded | Members can mark boarded at pickup without live GPS | `docs/pilot_passenger_boarded_execution_report.md` |
| Pilot worksite coords | Shared worksites expose public campus pins for Maps | `docs/pilot_worksite_coords_execution_report.md` |
| Pilot planned ETA labels | Trip card shows planned pickup window and destination arrival | `docs/pilot_planned_eta_labels_execution_report.md` |
| Pilot boarded progress | Trip progress includes colleagues-boarded stage | `docs/pilot_boarded_progress_execution_report.md` |
| Pilot worksite coords client | Flutter catalogue carries worksite public campus pins | `docs/pilot_worksite_coords_client_execution_report.md` |
| Pilot driver delayed | Trip card shows manual running-late minutes (not live traffic ETA) | `docs/pilot_driver_delayed_execution_report.md` |
| Pilot commute feedback | Post-trip behavioural tags for drivers and passengers (not star ratings) | `docs/pilot_commute_feedback_execution_report.md` |
| Pilot pickup tip | Short public recognition note on Circle and trip card | `docs/pilot_pickup_note_execution_report.md` |
| Pilot skip roster | Trip card names colleagues who cannot make today’s pickup | `docs/pilot_skip_roster_execution_report.md` |
| Pilot clear skip | Undo cannot-make-this-pickup before worksite arrival | `docs/pilot_clear_skip_execution_report.md` |
| Pilot waiting roster | Trip card names colleagues waiting at the agreed pickup | `docs/pilot_waiting_roster_execution_report.md` |
| Pilot boarded roster | Trip card names colleagues who have boarded | `docs/pilot_boarded_roster_execution_report.md` |
| Pilot walking roster | Trip card names colleagues on the way to pickup | `docs/pilot_walking_roster_execution_report.md` |
| Pilot last call | Driver last-call nudge at pickup before leaving | `docs/pilot_last_call_execution_report.md` |
| Pilot clear last call | Drivers can clear a last-call nudge on the trip card | `docs/pilot_clear_last_call_execution_report.md` |
| Pilot expected roster | Trip card names colleagues still expected who have not boarded | `docs/pilot_expected_roster_execution_report.md` |
| Pilot delayed roster | Trip card names colleagues running late to pickup with minute estimates | `docs/pilot_delayed_roster_execution_report.md` |
| Pilot clear looking | Drivers can clear looking-for-passenger on the trip card | `docs/pilot_clear_looking_execution_report.md` |
| Pilot ack roster | Trip card names colleagues who acknowledged the agreed pickup | `docs/pilot_ack_roster_execution_report.md` |
| Pilot spot vehicle | Passenger marks they can see the driver’s vehicle at pickup | `docs/pilot_spot_vehicle_execution_report.md` |
| Pilot clear spot | Passengers can clear the can-see-the-vehicle signal | `docs/pilot_clear_spot_execution_report.md` |
| Pilot clear walking | Passengers can clear the on-the-way-to-pickup signal | `docs/pilot_clear_walking_execution_report.md` |
| Pilot clear waiting | Passengers can clear the waiting-at-pickup signal | `docs/pilot_clear_waiting_execution_report.md` |
| Pilot clear boarded | Passengers can clear the boarded signal | `docs/pilot_clear_boarded_execution_report.md` |
| Pilot clear enroute | Drivers can clear the heading-to-pickup signal | `docs/pilot_clear_enroute_execution_report.md` |
| Pilot clear arrived | Drivers can clear the arrived-at-pickup signal | `docs/pilot_clear_arrived_execution_report.md` |
| Pilot clear underway | Drivers can clear the commute-underway signal | `docs/pilot_clear_underway_execution_report.md` |
| Pilot clear worksite | Drivers can clear the arrived-at-worksite signal | `docs/pilot_clear_worksite_execution_report.md` |
| Pilot clear ack | Passengers can clear the pickup acknowledgement | `docs/pilot_clear_ack_execution_report.md` |
| Pilot confirmed roster | Trip card names colleagues confirmed travelling for the journey | `docs/pilot_confirmed_roster_execution_report.md` |
| Pilot ready board | Drivers can mark ready for boarding at pickup | `docs/pilot_ready_board_execution_report.md` |
| Pilot clear ready board | Drivers can clear the ready-for-boarding signal | `docs/pilot_clear_ready_board_execution_report.md` |
| Pilot unconfirmed roster | Trip card names colleagues still awaiting confirmation | `docs/pilot_unconfirmed_roster_execution_report.md` |
| Pilot seat fill | Trip card shows confirmed and boarded seats against Circle capacity | `docs/pilot_seat_fill_execution_report.md` |
| Pilot trip summary copy | Copy plain-text trip summary from the next-journey card | `docs/pilot_trip_summary_copy_execution_report.md` |
| Pilot completed trip share | Native share sheet for the completed trip summary | `docs/pilot_complete_share_execution_report.md` |
| Pilot summary Maps links | Static pickup and worksite Maps links in shared trip summaries | `docs/pilot_summary_maps_execution_report.md` |
| Pilot journey history | Recent completed and archived journeys on the home board | `docs/pilot_journey_history_execution_report.md` |
| Pilot journey history detail | Open a completed/archived journey and share its summary | `docs/pilot_history_detail_execution_report.md` |
| Pilot journey deep-link | Complete/thanks notifications open `/journeys/:id` | `docs/pilot_journey_deeplink_execution_report.md` |
| Pilot journey history paging | Paginated journey history beyond the home preview | `docs/pilot_history_paging_execution_report.md` |
| Pilot journey history DB page | Database skip/take for history beyond the old fetch cap | `docs/pilot_history_db_page_execution_report.md` |
| Pilot auto worksite arrive | Auto-mark driver arrival when all boarded colleagues arrive | `docs/pilot_auto_worksite_arrive_execution_report.md` |
| Pilot thanks cost-share nudge | Soft Circle cost-share reminder after passenger thanks | `docs/pilot_thanks_cost_share_execution_report.md` |
| Pilot journey history cursor | Keyset cursor paging for journey history Load more | `docs/pilot_history_cursor_execution_report.md` |
| Pilot journey history state filter | Filter history by completed or archived | `docs/pilot_history_state_filter_execution_report.md` |
| Pilot journey history Circle filter | Filter history by one of your Circles | `docs/pilot_history_circle_filter_execution_report.md` |
| Pilot clear delay | Drivers can clear a running-late estimate on the trip card | `docs/pilot_clear_delay_execution_report.md` |
| Pilot SLO client | Flutter API reliability / audit snapshot | `docs/pilot_slo_client_execution_report.md` |
| Pilot organiser ops | Attendance, backup, seats, days, windows, meeting points, exports, rate limits | `docs/pilot_readiness.md`, `backend/scripts/demo_pilot_organiser_ops.sh` |
| Pilot overnight | Overnight windows, journey generation, confirmation missed math, demo | `docs/pilot_overnight_window_execution_report.md`, `backend/scripts/demo_pilot_overnight.sh` |
| Pilot offline polish | Organiser detail patches, cost-share, optimistic pause/resume/backup | `docs/pilot_organiser_outbox_execution_report.md`, `docs/pilot_pause_optimistic_execution_report.md` |
| Pilot readiness | Human validation gate and deferred company-scale items | `docs/pilot_readiness.md` |
| Company scale | IdP/FCM seams shipped; live credentials after validation | **`docs/master_efficiency_roadmap.md`** (item 62) |

**North star:** verified colleagues form recurring Commute Circles that survive real working weeks (confirmations, cancellations, backups) without exposing exact home addresses or pretending to verify licences, insurance or character.

Read `docs/master_efficiency_roadmap.md` for the ranked improvement plan, efficiency metrics and what to build next. Read `docs/product_differentiation.md` for identity guardrails.

## Current capability

- Flutter client with Material 3, Riverpod, `go_router` and repository interfaces.
- Local demo mode with fictional workplaces, Circles, matching and persistence.
- Optional backend mode (`COLEGGO_USE_BACKEND`) with Node.js/Express, PostgreSQL/Prisma, JWT auth, Circles, journeys and notifications.
- Simulated workplace verification code in local mode: `246810`.

Prototype safety boundary: all organisations and profiles in fixtures are fictional. Workplace verification confirms simulated access to a workplace email, not identity or driving fitness. Drivers remain responsible for their vehicle, licence and insurance. Prefer public meeting points.

## Run locally (Flutter)

```bash
flutter pub get
flutter run
```

### Backend-backed client

```bash
# terminal 1
cd backend && cp .env.example .env && docker compose up -d
npm install && npx prisma migrate dev && npx prisma db seed && npm run dev

# terminal 2
flutter run --dart-define=COLEGGO_USE_BACKEND=true --dart-define=COLEGGO_API_BASE_URL=http://localhost:3000
```

See `backend/README.md` and `docs/staging_deployment.md` for API and staging details.

## Quality checks

```bash
dart format --output=none --set-exit-if-changed lib test
flutter analyze
flutter test
```

Backend:

```bash
cd backend && npm test
```

## Architecture snapshot

```text
Screens → Riverpod controllers → repository interfaces
                                      ├─ local mock repos + SharedPreferences
                                      └─ backend API client (optional)
```

Important local state is one versioned JSON snapshot. Production direction is server-authoritative Circles, journeys and matching, with the client as a cache and UI layer. Mock and production implementations stay separated on purpose.

## Documentation map

- `docs/master_efficiency_roadmap.md` – master plan and senior critique
- `docs/domain_model.md` – domain vocabulary
- `docs/privacy_product_principles.md` – discovery and location rules
- `docs/future_backend_requirements.md` – backend backlog
- `docs/prototype_validation_plan.md` – user validation before pilot
- `docs/v4_migration.md` – local-to-server migration
- `AGENTS.md` – contributor rules
