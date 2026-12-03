# Case study (demo project): automating website enquiries for a small business

*This is a demonstration project built with sample data. It is not a client engagement.*

## The problem

Small businesses (coaching institutes, agencies, real estate offices) collect enquiries through website forms and then copy them into spreadsheets, reply by hand, and lose track of follow-ups. Enquiries get missed, duplicated or answered late.

## The solution

SmartFlow connects the website form to Google Sheets and Gmail through n8n:

- Every enquiry is validated, numbered (`SF-1001`) and stored in a Google Sheet.
- The customer gets an instant confirmation email; the owner gets a notification.
- Repeat submissions are detected and not stored twice; invalid ones are logged separately.
- A daily email report shows new enquiries, status counts and services requested.
- Failures alert the owner automatically, and a saved enquiry is never lost because of an email problem.

## How it was built

React form, n8n workflows (intake, daily report, error handler), Google Sheets and Gmail, Docker with automatic HTTPS. Settings for each business live in one file, so the same system is set up for a new client without changing the workflows.

## Tested

- Validation, duplicates, rate limiting and invalid input
- Load test of 100 submissions found the Google Sheets quota limit; after adding retries, 45 of 45 passed
- Simultaneous submissions are queued and all get unique IDs (8 of 8 in the test)
- Simulated Gmail and Google Sheets outages: no lost or duplicated records, owner alerted

## Limits, stated honestly

Built for small-business volume: about 15 enquiries per minute with Google Sheets as storage. Higher volume needs a database, which the design allows.
