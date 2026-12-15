# Coleggo pilot readiness

**Date:** 28 November 2026  
**Status:** Engineering pilot stack is ready for moderated human validation. Real IdP/FCM remain deferred.

## What is ready

| Area | Status | Where |
| --- | --- | --- |
| Commute Circles, journeys, matching | Done | Phase 1–3 + Flutter |
| Invites, organiser tools, messaging | Done | Phase 2 + invite client |
| Audit, SLO, export/retention, capacity | Done | Phase 3 + SLO client |
| Mock OIDC / mock push / offline outbox | Done | Connectivity + push/OIDC clients |
| FCM/APNs fail-closed provider seam | Done | `docs/pilot_fcm_seam_execution_report.md` |
| OIDC token/userinfo exchange seam | Done | `docs/pilot_oidc_seam_execution_report.md` |
| Verification renewal Flutter client | Done | `docs/pilot_renewal_client_execution_report.md` |
| Privacy / retention facilitator client | Done | `docs/pilot_retention_client_execution_report.md` |
| Capacity hints organiser client | Done | `docs/pilot_capacity_client_execution_report.md` |
| Matching explainability client | Done | `docs/pilot_match_explain_execution_report.md` |
| Facilitator jobs client | Done | `docs/pilot_jobs_client_execution_report.md` |
| Reliability signals client | Done | `docs/pilot_reliability_client_execution_report.md` |
| Telemetry diagnostics client | Done | `docs/pilot_telemetry_client_execution_report.md` |
| Moderation queue client | Done | `docs/pilot_moderation_client_execution_report.md` |
| Incident queue client | Done | `docs/pilot_incident_client_execution_report.md` |
| Attendance summary client | Done | `docs/pilot_attendance_client_execution_report.md` |
| Backup nomination client | Done | `docs/pilot_backup_client_execution_report.md` |
| Efficiency markdown export | Done | `docs/pilot_efficiency_export_execution_report.md` |
| Membership pause/leave offline outbox | Done | `docs/pilot_membership_offline_execution_report.md` |
| Mock attestation diagnostics client | Done | `docs/pilot_attestation_client_execution_report.md` |
| Offline outbox inspector | Done | `docs/pilot_outbox_inspector_execution_report.md` |
| Circle seats organiser client | Done | `docs/pilot_seats_client_execution_report.md` |
| Custom quiet hours picker | Done | `docs/pilot_quiet_hours_execution_report.md` |
| Quiet hours overnight label | Done | `docs/pilot_quiet_overnight_execution_report.md` |
| Meeting-point organiser polish | Done | `docs/pilot_meeting_point_execution_report.md` |
| Departure window organiser client | Done | `docs/pilot_departure_window_execution_report.md` |
| Commuting days organiser client | Done | `docs/pilot_circle_days_execution_report.md` |
| Organiser ops facilitator demo | Done | `docs/pilot_organiser_demo_execution_report.md` |
| Rate-limit diagnostics client | Done | `docs/pilot_rate_limit_client_execution_report.md` |
| Weekend commuting day labels | Done | `docs/pilot_weekend_days_execution_report.md` |
| Overnight departure windows | Done | `docs/pilot_overnight_window_execution_report.md` |
| Overnight journey generation | Done | `docs/pilot_overnight_journeys_execution_report.md` |
| Overnight confirmation missed math | Done | `docs/pilot_overnight_confirm_execution_report.md` |
| Overnight facilitator demo | Done | `docs/pilot_overnight_demo_execution_report.md` |
| Hardening metrics, incidents, validation notes | Done | Hardening + validation pack |
| Flutter facilitator surfaces | Done | Parity through SLO client |
| Optional colleague cost-share suggestion | Done | Cost-share slice |
| Cost-share corridor bands + clear | Done | `docs/pilot_cost_share_bands_execution_report.md` |
| Organiser Circle details offline outbox | Done | `docs/pilot_organiser_outbox_execution_report.md` |
| Cost-share apply/clear offline outbox | Done | `docs/pilot_cost_share_outbox_execution_report.md` |
| Optimistic Circle pause/resume/backup offline | Done | `docs/pilot_pause_optimistic_execution_report.md` |
| Consumer social OAuth (Google / Apple / Microsoft) | Done | `docs/pilot_social_oauth_execution_report.md` |
| Social unlink + email account bootstrap | Done | `docs/pilot_social_unlink_execution_report.md` |
| Set password for social-only accounts | Done | `docs/pilot_set_password_execution_report.md` |
| Settings sign out | Done | `docs/pilot_sign_out_execution_report.md` |
| Auth invitation through account create | Done | `docs/pilot_auth_invite_execution_report.md` |
| Auth validation pack (demo + tasks) | Done | `docs/pilot_auth_validation_execution_report.md` |
| Incident / Circle domain transitions | Done | `docs/pilot_domain_enums_execution_report.md` |
| Worksite colleague profile directory | Done | `docs/pilot_profile_client_execution_report.md` |
| Workplace directory sync (backend search) | Done | `docs/pilot_workplace_sync_execution_report.md` |
| Match list sync (backend mode) | Done | `docs/pilot_match_sync_execution_report.md` |
| Worksite labels via workplace repository | Done | `docs/pilot_worksite_lookup_execution_report.md` |
| Colleague display names via profile repository | Done | `docs/pilot_member_names_execution_report.md` |
| Commute request transition guards | Done | `docs/pilot_request_states_execution_report.md` |
| Reliability sync (backend mode) | Done | `docs/pilot_reliability_sync_execution_report.md` |
| Validation severity enum + checklist | Done | `docs/pilot_validation_severity_execution_report.md` |
| Requester cancel pending join requests | Done | `docs/pilot_request_cancel_execution_report.md` |
| Server-authoritative request expiry | Done | `docs/pilot_request_expiry_execution_report.md` |
| Moderation report transition guards | Done | `docs/pilot_moderation_states_execution_report.md` |
| Membership leave / backup nomination guards | Done | `docs/pilot_membership_guards_execution_report.md` |
| Message delivery state transitions | Done | `docs/pilot_delivery_states_execution_report.md` |
| Organiser transfer before leave | Done | `docs/pilot_organiser_transfer_execution_report.md` |
| Request type / incident category enums | Done | `docs/pilot_category_enums_execution_report.md` |
| Attendance status transition guards | Done | `docs/pilot_attendance_states_execution_report.md` |
| Worksite approximate area catalog | Done | `docs/pilot_area_catalog_execution_report.md` |
| Notification type Prisma enum | Done | `docs/pilot_notification_types_execution_report.md` |
| Notification priority + join/backup notify | Done | `docs/pilot_notification_priority_execution_report.md` |
| Push platform / attestation state enums | Done | `docs/pilot_device_enums_execution_report.md` |
| Backend-mode area catalog without MockData fallback | Done | `docs/pilot_area_fallback_execution_report.md` |
| Telemetry kind Prisma enum | Done | `docs/pilot_telemetry_kind_execution_report.md` |
| Verification without MockData workplace fallback | Done | `docs/pilot_verify_workplace_execution_report.md` |
| Matching corridors via workplace catalog | Done | `docs/pilot_match_corridors_execution_report.md` |
| Confirmation-window reminder notifications | Done | `docs/pilot_confirm_remind_execution_report.md` |
| Backend-mode notifications sync from server | Done | `docs/pilot_notif_sync_execution_report.md` |
| Request expiry notifies the requester | Done | `docs/pilot_expiry_notify_execution_report.md` |
| Domain event subject type Prisma enum | Done | `docs/pilot_event_subject_execution_report.md` |
| Domain event type Prisma enum | Done | `docs/pilot_event_types_execution_report.md` |
| Legal hold scope Prisma enum | Done | `docs/pilot_legal_hold_scope_execution_report.md` |
| Circle pause / resume audit + member notify | Done | `docs/pilot_circle_pause_audit_execution_report.md` |
| Circle settings / cost-share member notify | Done | `docs/pilot_circle_settings_notify_execution_report.md` |
| Membership lifecycle notify + archive audit | Done | `docs/pilot_membership_notify_execution_report.md` |
| Journey backup notify + request-cancel audit | Done | `docs/pilot_backup_cancel_notify_execution_report.md` |
| Join request decline audit event | Done | `docs/pilot_request_decline_audit_execution_report.md` |
| Journey confirmation-window job audit | Done | `docs/pilot_journey_job_audit_execution_report.md` |
| Workplace invitation rotate audit | Done | `docs/pilot_invite_rotate_audit_execution_report.md` |
| Corridor band / HTTP method enums | Done | `docs/pilot_corridor_idempotency_enums_execution_report.md` |
| Journey generation job audit | Done | `docs/pilot_generate_journeys_audit_execution_report.md` |
| Workplace verification / preferences audit | Done | `docs/pilot_auth_profile_audit_execution_report.md` |
| Retention job audit | Done | `docs/pilot_retention_job_audit_execution_report.md` |
| Invitation rotate organiser guard | Done | `docs/pilot_invite_rotate_guard_execution_report.md` |
| Persist cost-share corridor band | Done | `docs/pilot_corridor_band_persist_execution_report.md` |
| Cost-share PATCH audit | Done | `docs/pilot_cost_share_patch_audit_execution_report.md` |
| Manual job actor linkage | Done | `docs/pilot_job_actor_linkage_execution_report.md` |
| Telemetry platform enum | Done | `docs/pilot_telemetry_platform_execution_report.md` |
| Validation task outcome enum | Done | `docs/pilot_validation_outcome_execution_report.md` |
| Circle create audit via migrate | Done | `docs/pilot_circle_create_audit_execution_report.md` |
| Circle message send audit | Done | `docs/pilot_message_send_audit_execution_report.md` |
| Quiet notify for auto-flagged messages | Done | `docs/pilot_flagged_message_quiet_execution_report.md` |
| Full-profile register / OIDC create audit | Done | `docs/pilot_register_audit_execution_report.md` |
| Validation session device enum | Done | `docs/pilot_validation_device_execution_report.md` |
| Push device register / remove audit | Done | `docs/pilot_push_device_audit_execution_report.md` |
| Validation session create / update audit | Done | `docs/pilot_validation_session_audit_execution_report.md` |
| Legal hold place / release API | Done | `docs/pilot_legal_hold_api_execution_report.md` |
| Flutter legal hold place / release client | Done | `docs/pilot_legal_hold_client_execution_report.md` |
| Legal hold worksite-lead guard | Done | `docs/pilot_legal_hold_guard_execution_report.md` |
| Workplace invitation resolve audit | Done | `docs/pilot_invite_resolve_audit_execution_report.md` |
| Workplace invitation resolve IP rate limit | Done | `docs/pilot_invite_resolve_limit_execution_report.md` |
| Push test send audit | Done | `docs/pilot_push_test_audit_execution_report.md` |
| Workplace invitation resolve failure audit | Done | `docs/pilot_invite_fail_audit_execution_report.md` |
| Login IP rate limit and audit | Done | `docs/pilot_login_guard_execution_report.md` |
| Refresh token IP rate limit and audit | Done | `docs/pilot_refresh_guard_execution_report.md` |
| Social OAuth callback IP rate limit and audit | Done | `docs/pilot_social_guard_execution_report.md` |
| Workplace OIDC callback IP rate limit and audit | Done | `docs/pilot_oidc_guard_execution_report.md` |
| Register failure audit | Done | `docs/pilot_register_fail_execution_report.md` |
| Social link rate limit and failure audit | Done | `docs/pilot_social_link_guard_execution_report.md` |
| Set-password rate limit and failure audit | Done | `docs/pilot_set_password_guard_execution_report.md` |
| Workplace verification rate limit and failure audit | Done | `docs/pilot_verify_guard_execution_report.md` |
| Social unlink rate limit and failure audit | Done | `docs/pilot_social_unlink_guard_execution_report.md` |
| Auth rate-limit policies in facilitator diagnostics | Done | `docs/pilot_auth_rate_diag_execution_report.md` |
| Persist idempotency keys before sending responses | Done | `docs/pilot_idempotency_persist_execution_report.md` |
| Account export and delete rate limits | Done | `docs/pilot_account_guard_execution_report.md` |
| Preferences rate limit and failure audit | Done | `docs/pilot_preferences_guard_execution_report.md` |
| Profile migrate rate limit and audit | Done | `docs/pilot_migrate_guard_execution_report.md` |
| Social OAuth and OIDC start IP rate limits | Done | `docs/pilot_oauth_start_guard_execution_report.md` |
| Sign-out refresh-token revoke | Done | `docs/pilot_logout_revoke_execution_report.md` |
| Sign-out-everywhere | Done | `docs/pilot_logout_all_execution_report.md` |
| Push device and test-send rate limits | Done | `docs/pilot_push_device_guard_execution_report.md` |
| Manual facilitator jobs rate limit | Done | `docs/pilot_jobs_guard_execution_report.md` |
| Legal hold place and release rate limit | Done | `docs/pilot_legal_hold_limit_execution_report.md` |
| Workplace invitation rotate rate limit | Done | `docs/pilot_invite_rotate_limit_execution_report.md` |
| Message moderation report rate limit | Done | `docs/pilot_message_report_limit_execution_report.md` |
| Moderation review and escalate rate limit | Done | `docs/pilot_moderation_review_limit_execution_report.md` |
| Incident report rate limit | Done | `docs/pilot_incident_report_limit_execution_report.md` |
| Incident status update rate limit | Done | `docs/pilot_incident_update_limit_execution_report.md` |
| Validation session create rate limit | Done | `docs/pilot_validation_session_limit_execution_report.md` |
| Validation session update rate limit | Done | `docs/pilot_validation_update_limit_execution_report.md` |
| Validation pack export rate limit | Done | `docs/pilot_validation_export_limit_execution_report.md` |
| Journey cancel rate limit | Done | `docs/pilot_journey_cancel_limit_execution_report.md` |
| Journey backup nomination rate limit | Done | `docs/pilot_journey_backup_limit_execution_report.md` |
| Join request cancel rate limit | Done | `docs/pilot_request_cancel_limit_execution_report.md` |
| Circle join accept rate limit | Done | `docs/pilot_circle_accept_limit_execution_report.md` |
| Circle join decline rate limit | Done | `docs/pilot_circle_decline_limit_execution_report.md` |
| Circle leave rate limit | Done | `docs/pilot_circle_leave_limit_execution_report.md` |
| Circle pause and resume rate limit | Done | `docs/pilot_circle_pause_limit_execution_report.md` |
| Circle settings update rate limit | Done | `docs/pilot_circle_settings_limit_execution_report.md` |
| Circle cost-share apply rate limit | Done | `docs/pilot_cost_share_apply_limit_execution_report.md` |
| Circle backup driver nomination rate limit | Done | `docs/pilot_backup_driver_limit_execution_report.md` |
| Circle organiser transfer rate limit | Done | `docs/pilot_transfer_organiser_limit_execution_report.md` |
| Membership pause participation rate limit | Done | `docs/pilot_pause_participation_limit_execution_report.md` |
| Notification mark-read rate limit | Done | `docs/pilot_notif_read_limit_execution_report.md` |
| Match ranking rate limit | Done | `docs/pilot_match_limit_execution_report.md` |
| Colleague profile directory rate limit | Done | `docs/pilot_profiles_limit_execution_report.md` |
| Reliability profile rate limit | Done | `docs/pilot_reliability_limit_execution_report.md` |
| Facilitator metrics rate limit | Done | `docs/pilot_metrics_limit_execution_report.md` |
| Quiet-hours all-day boundary | Done | `docs/pilot_quiet_hours_allday_execution_report.md` |
| Notification inbox list rate limit | Done | `docs/pilot_notif_list_limit_execution_report.md` |
| Circle list and detail rate limit | Done | `docs/pilot_circles_read_limit_execution_report.md` |
| Next journey read rate limit | Done | `docs/pilot_journeys_next_limit_execution_report.md` |
| Request inbox read rate limit | Done | `docs/pilot_requests_mine_limit_execution_report.md` |
| Circle message inbox read rate limit | Done | `docs/pilot_messages_read_limit_execution_report.md` |
| Incident queue read rate limit | Done | `docs/pilot_incidents_read_limit_execution_report.md` |
| Moderation queue read rate limit | Done | `docs/pilot_moderation_read_limit_execution_report.md` |
| Legal hold list read rate limit | Done | `docs/pilot_legal_holds_read_limit_execution_report.md` |
| Push status read rate limit | Done | `docs/pilot_push_read_limit_execution_report.md` |
| Account session read rate limit | Done | `docs/pilot_auth_read_limit_execution_report.md` |
| Telemetry diagnostics read rate limit | Done | `docs/pilot_telemetry_read_limit_execution_report.md` |
| Validation pack read rate limit | Done | `docs/pilot_validation_read_limit_execution_report.md` |
| Workplace membership read rate limit | Done | `docs/pilot_workplaces_read_limit_execution_report.md` |
| Manual job catalogue rate limit | Done | `docs/pilot_jobs_catalog_limit_execution_report.md` |
| Public workplace catalogue rate limit | Done | `docs/pilot_workplaces_public_limit_execution_report.md` |
| Auth provider status rate limit | Done | `docs/pilot_auth_status_limit_execution_report.md` |
| Rate-limit Retry-After header | Done | `docs/pilot_rate_limit_retry_after_execution_report.md` |
| Client Retry-After wait copy | Done | `docs/pilot_client_retry_after_execution_report.md` |
| Outbox rate-limit retry | Done | `docs/pilot_outbox_rate_limit_execution_report.md` |
| Outbox Retry-After delayed flush | Done | `docs/pilot_outbox_retry_after_execution_report.md` |
| Rate-limit exceeded audit | Done | `docs/pilot_rate_limit_audit_execution_report.md` |
| Message rate-limit audit | Done | `docs/pilot_message_rate_audit_execution_report.md` |
| Membership rate-limit audit | Done | `docs/pilot_membership_rate_audit_execution_report.md` |
| Incident rate-limit audit | Done | `docs/pilot_incident_rate_audit_execution_report.md` |
| Moderation rate-limit audit | Done | `docs/pilot_moderation_rate_audit_execution_report.md` |
| Validation rate-limit audit | Done | `docs/pilot_validation_rate_audit_execution_report.md` |
| Journey rate-limit audit | Done | `docs/pilot_journey_rate_audit_execution_report.md` |
| Circle ops rate-limit audit | Done | `docs/pilot_circle_ops_rate_audit_execution_report.md` |
| Circle lead rate-limit audit | Done | `docs/pilot_circle_lead_rate_audit_execution_report.md` |
| Participation rate-limit audit | Done | `docs/pilot_participation_rate_audit_execution_report.md` |
| Notification and legal hold rate-limit audit | Done | `docs/pilot_notif_hold_rate_audit_execution_report.md` |
| Push rate-limit audit | Done | `docs/pilot_push_rate_audit_execution_report.md` |
| Ops write rate-limit audit | Done | `docs/pilot_ops_write_rate_audit_execution_report.md` |
| Auth write rate-limit audit | Done | `docs/pilot_auth_write_rate_audit_execution_report.md` |
| Auth IP rate-limit audit | Done | `docs/pilot_auth_ip_rate_audit_execution_report.md` |
| Read rate-limit audit | Done | `docs/pilot_read_rate_audit_execution_report.md` |
| Rate-limit audit coverage guard | Done | `docs/pilot_rate_audit_guard_execution_report.md` |
| IP rate-limit policy catalogue | Done | `docs/pilot_ip_rate_policies_execution_report.md` |
| IP rate-limit snapshot | Done | `docs/pilot_ip_rate_snapshot_execution_report.md` |
| Rate-limits facilitator demo | Done | `docs/pilot_rate_limits_demo_execution_report.md` |
| Hardening Retry-After headers | Done | `docs/pilot_hardening_retry_after_execution_report.md` |
| Integration Retry-After headers | Done | `docs/pilot_integration_retry_after_execution_report.md` |
| Roadmap critical-gaps truth-up | Done | `docs/pilot_roadmap_truth_execution_report.md` |
| Work-email mailbox proof OTP | Done | `docs/pilot_work_email_otp_execution_report.md` |
| Workplace OIDC trust alignment | Done | `docs/pilot_oidc_workplace_trust_execution_report.md` |
| Match discovery verification gate | Done | `docs/pilot_match_verify_gate_execution_report.md` |
| Circle join verification gate | Done | `docs/pilot_join_verify_gate_execution_report.md` |
| Circle create verification gate | Done | `docs/pilot_create_verify_gate_execution_report.md` |
| Invitation rotate verification gate | Done | `docs/pilot_invite_verify_gate_execution_report.md` |
| Circle messaging verification gate | Done | `docs/pilot_message_verify_gate_execution_report.md` |
| Circle accept verification gate | Done | `docs/pilot_accept_verify_gate_execution_report.md` |
| Journey confirm verification gate | Done | `docs/pilot_journey_verify_gate_execution_report.md` |
| Unverified membership pause job | Done | `docs/pilot_unverified_pause_execution_report.md` |
| Verification renewal membership resume | Done | `docs/pilot_verify_resume_execution_report.md` |
| Journey trip card | Done | `docs/pilot_trip_card_execution_report.md` |
| Journey pickup acknowledgement | Done | `docs/pilot_pickup_ack_execution_report.md` |
| UK meeting-place search seam | Done | `docs/pilot_meeting_places_execution_report.md` |
| Meeting-place catalogue bind | Done | `docs/pilot_meeting_place_bind_execution_report.md` |
| Driver heading-to-pickup signal | Done | `docs/pilot_driver_enroute_execution_report.md` |
| Driver arrived-at-pickup signal | Done | `docs/pilot_driver_arrived_execution_report.md` |
| Open pickup in external Maps | Done | `docs/pilot_pickup_maps_link_execution_report.md` |
| Journey underway to worksite | Done | `docs/pilot_journey_underway_execution_report.md` |
| Arrived at worksite signal | Done | `docs/pilot_arrived_worksite_execution_report.md` |
| Open worksite in external Maps | Done | `docs/pilot_worksite_maps_link_execution_report.md` |
| Pickup-to-worksite directions | Done | `docs/pilot_commute_directions_execution_report.md` |
| Waiting at pickup signal | Done | `docs/pilot_waiting_pickup_execution_report.md` |
| Trip card progress phase | Done | `docs/pilot_trip_progress_execution_report.md` |
| UK meeting-place expansion | Done | `docs/pilot_uk_places_expand_execution_report.md` |
| Structured vehicle details | Done | `docs/pilot_vehicle_details_execution_report.md` |
| Passenger boarded signal | Done | `docs/pilot_passenger_boarded_execution_report.md` |
| Worksite public map coords | Done | `docs/pilot_worksite_coords_execution_report.md` |
| Planned ETA labels | Done | `docs/pilot_planned_eta_labels_execution_report.md` |
| Boarded progress stage | Done | `docs/pilot_boarded_progress_execution_report.md` |
| Worksite coords on Flutter catalogue | Done | `docs/pilot_worksite_coords_client_execution_report.md` |
| Driver running-late estimate | Done | `docs/pilot_driver_delayed_execution_report.md` |
| Post-trip commute feedback | Done | `docs/pilot_commute_feedback_execution_report.md` |
| Trip card seat fill | Done | `docs/pilot_seat_fill_execution_report.md` |
| Trip summary copy | Done | `docs/pilot_trip_summary_copy_execution_report.md` |
| Clear running-late estimate | Done | `docs/pilot_clear_delay_execution_report.md` |
| On the way to pickup signal | Done | `docs/pilot_walking_pickup_execution_report.md` |
| Passenger late-to-pickup estimate | Done | `docs/pilot_passenger_delay_execution_report.md` |
| Passenger skip today | Done | `docs/pilot_passenger_skip_execution_report.md` |
| Driver looking at pickup | Done | `docs/pilot_looking_pickup_execution_report.md` |
| Pickup recognition tip | Done | `docs/pilot_pickup_note_execution_report.md` |
| Skip roster on trip card | Done | `docs/pilot_skip_roster_execution_report.md` |
| Clear skip today | Done | `docs/pilot_clear_skip_execution_report.md` |
| Waiting-at-pickup roster | Done | `docs/pilot_waiting_roster_execution_report.md` |
| Boarded roster | Done | `docs/pilot_boarded_roster_execution_report.md` |
| Walking-to-pickup roster | Done | `docs/pilot_walking_roster_execution_report.md` |
| Driver last call at pickup | Done | `docs/pilot_last_call_execution_report.md` |
| Clear driver last call | Done | `docs/pilot_clear_last_call_execution_report.md` |
| Still-expected roster | Done | `docs/pilot_expected_roster_execution_report.md` |
| Late-to-pickup roster | Done | `docs/pilot_delayed_roster_execution_report.md` |
| Clear looking at pickup | Done | `docs/pilot_clear_looking_execution_report.md` |
| Pickup-acknowledged roster | Done | `docs/pilot_ack_roster_execution_report.md` |
| Spotted vehicle at pickup | Done | `docs/pilot_spot_vehicle_execution_report.md` |
| Clear spotted vehicle | Done | `docs/pilot_clear_spot_execution_report.md` |
| Clear on the way to pickup | Done | `docs/pilot_clear_walking_execution_report.md` |
| Clear waiting at pickup | Done | `docs/pilot_clear_waiting_execution_report.md` |
| Clear boarded | Done | `docs/pilot_clear_boarded_execution_report.md` |
| Clear heading to pickup | Done | `docs/pilot_clear_enroute_execution_report.md` |
| Clear arrived at pickup | Done | `docs/pilot_clear_arrived_execution_report.md` |
| Clear commute underway | Done | `docs/pilot_clear_underway_execution_report.md` |
| Clear arrived at worksite | Done | `docs/pilot_clear_worksite_execution_report.md` |
| Clear pickup acknowledgement | Done | `docs/pilot_clear_ack_execution_report.md` |
| Confirmed-travelling roster | Done | `docs/pilot_confirmed_roster_execution_report.md` |
| Ready for boarding | Done | `docs/pilot_ready_board_execution_report.md` |
| Clear ready for boarding | Done | `docs/pilot_clear_ready_board_execution_report.md` |
| Awaiting-confirmation roster | Done | `docs/pilot_unconfirmed_roster_execution_report.md` |
| Passenger arrived at worksite | Done | `docs/pilot_passenger_worksite_execution_report.md` |
| Clear passenger arrived at worksite | Done | `docs/pilot_clear_passenger_worksite_execution_report.md` |
| Passenger worksite progress stage | Done | `docs/pilot_worksite_progress_execution_report.md` |
| Still-travelling-to-worksite roster | Done | `docs/pilot_enroute_roster_execution_report.md` |
| Seat fill includes worksite arrivals | Done | `docs/pilot_seat_worksite_execution_report.md` |
| Worksite-leg running-late estimate | Done | `docs/pilot_worksite_delay_execution_report.md` |
| Seat fill includes still travelling | Done | `docs/pilot_seat_travelling_execution_report.md` |
| All boarded colleagues at worksite | Done | `docs/pilot_all_worksite_execution_report.md` |
| Suggest driver confirm worksite arrival | Done | `docs/pilot_suggest_arrived_execution_report.md` |
| Notify driver all boarded at worksite | Done | `docs/pilot_all_worksite_notify_execution_report.md` |
| Suggest leave commute feedback | Done | `docs/pilot_feedback_nudge_execution_report.md` |
| Mark commute complete | Done | `docs/pilot_journey_complete_execution_report.md` |
| Pending feedback roster | Done | `docs/pilot_feedback_roster_execution_report.md` |
| Clear commute complete | Done | `docs/pilot_clear_complete_execution_report.md` |
| Copy completed trip summary | Done | `docs/pilot_complete_summary_execution_report.md` |
| Share completed trip summary | Done | `docs/pilot_complete_share_execution_report.md` |
| Maps links in trip summary copy | Done | `docs/pilot_summary_maps_execution_report.md` |
| Recent journey history | Done | `docs/pilot_journey_history_execution_report.md` |
| Journey history detail | Done | `docs/pilot_history_detail_execution_report.md` |
| Journey-specific complete deep-link | Done | `docs/pilot_journey_deeplink_execution_report.md` |
| Paginated journey history | Done | `docs/pilot_history_paging_execution_report.md` |
| Database-backed history paging | Done | `docs/pilot_history_db_page_execution_report.md` |
| Auto worksite arrival from boarded signals | Done | `docs/pilot_auto_worksite_arrive_execution_report.md` |
| Cost-share nudge after thanks | Done | `docs/pilot_thanks_cost_share_execution_report.md` |
| Keyset journey history cursors | Done | `docs/pilot_history_cursor_execution_report.md` |
| Journey history state filter | Done | `docs/pilot_history_state_filter_execution_report.md` |
| Journey history Circle filter | Done | `docs/pilot_history_circle_filter_execution_report.md` |
| Complete nudge from feedback state | Done | `docs/pilot_complete_nudge_execution_report.md` |
| Prefer active next journey | Done | `docs/pilot_next_prefer_active_execution_report.md` |
| Completed next-journey window | Done | `docs/pilot_complete_window_execution_report.md` |
| Configurable completed window hours | Done | `docs/pilot_complete_window_hours_execution_report.md` |
| Commute feedback working-day expiry | Done | `docs/pilot_feedback_expiry_execution_report.md` |
| Thank-you working-day expiry | Done | `docs/pilot_thanks_expiry_execution_report.md` |
| Completed journey working-day archive | Done | `docs/pilot_complete_archive_execution_report.md` |
| Archive uses workplace completed-window hours | Done | `docs/pilot_archive_window_hours_execution_report.md` |
| Delay mark working-day expiry | Done | `docs/pilot_delay_expiry_execution_report.md` |

## Human gate (blocking company scale)

Run `docs/prototype_validation_plan.md` with 5–8 real commuters:

1. Facilitators use **Validation notes** and **Validation export**.
2. Capture critical/high issues before wider rollout.
3. Keep aliases only; no real home addresses or sensitive IDs.

## Explicitly deferred

- Real company IdP (Entra/Okta/Auth0) token exchange
- Real FCM / APNs delivery
- Real OpenTelemetry collectors / vendor crash reporting
- Drift/SQLite beyond SharedPreferences outbox
- Live payment rails (non-goal for marketplace; optional settle-outside-app share only)
- Live Google/Mapbox place search, interactive map tracking and traffic ETA

## Facilitator quick path

```bash
cd backend && npm test
bash backend/scripts/demo_pilot_hardening.sh
bash backend/scripts/demo_pilot_observability.sh
bash backend/scripts/demo_pilot_validation_pack.sh
bash backend/scripts/demo_pilot_organiser_ops.sh
bash backend/scripts/demo_pilot_overnight.sh
bash backend/scripts/demo_pilot_social_oauth.sh
bash backend/scripts/demo_pilot_rate_limits.sh
```

In the Flutter backend build (Settings):

- Corridor efficiency (copy markdown export)
- API reliability
- Validation notes
- Mock push deliveries (custom quiet hours)
- Telemetry diagnostics (mock attestation)
- Offline outbox inspector
- Workplace invitation
- Linked accounts (Google / Apple / Microsoft)
- Sync / flush offline outbox

On Circle details (organiser):

- Adjust seats, commuting days, departure window
- Nominate backup
- Attendance summary
