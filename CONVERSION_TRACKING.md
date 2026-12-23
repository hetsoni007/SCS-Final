# Conversion tracking

Events are gated by analytics consent. Browser events are restricted to the production hostname. Configure the existing public GA, GTM and Ads settings in the deployment environment. Never put secrets in NEXT_PUBLIC variables.

- page_view: platform analytics configuration
- service_view, portfolio_view, case_study_view: route navigation
- calculator_started, calculator_completed: interaction and estimate
- proposal_started, proposal_step_completed: enquiry progression
- form_started, form_validation_error, form_submission_failed: form lifecycle
- generate_lead: confirmed submission
- whatsapp_click, email_click, phone_click: contact links
- calendly_opened, meeting_booked: opening and confirmed Calendly event
- resource_download: download action

Attribution is session-scoped and collected after consent. Do not configure GTM to forward contact details or descriptions. Verify tags in the production consent configuration before launch.
Google and Meta scripts now start only after an affirmative analytics choice. Verify consent behaviour on staging with the intended production hostname.
