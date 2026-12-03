# SmartFlow: guide for the business owner

SmartFlow handles enquiries from your website automatically. You don't need to open anything technical. Everything you work with is in your Google Sheet and your email.

## What happens when a customer sends an enquiry

1. They fill in the form on your website.
2. A new row appears in the **Enquiries** tab of your Google Sheet, with a reference number like `SF-1001`.
3. The customer gets a confirmation email with that reference number.
4. You get an email with their details.

If someone sends the same message twice within 30 minutes, it is recorded only once.

## Your Google Sheet

| Tab | What it holds | What you do |
|-----|---------------|-------------|
| Enquiries | Every real enquiry | Update the Status column as you work |
| Rejected | Form submissions that were incomplete or invalid (often spam) | Nothing, just for reference |
| Duplicates | Repeat submissions that were not saved again | Nothing |
| Error Log | Technical problems | Tell your support person if rows appear |

## Tracking enquiries: the Status column

Change the **Status** cell of a row as you go:

- **New**: just arrived (set automatically)
- **Contacted**: you have replied
- **In Progress**: you are working on it
- **Closed**: finished
- **Rejected**: you decided not to take it

You may add your own columns to the right of *Created At* (for example *Notes* or *Assigned To*). Please don't rename, reorder or delete the existing columns, and don't edit *Lead ID* or *Created At*.

## The daily report

Every evening at 20:00 you get an email with today's enquiries, how many are in each status, which services were asked about, and how many were rejected or duplicates.

## If something goes wrong

You will get an email titled **"[Your business] Workflow failed"**. Customers' enquiries that were already saved are never lost. Forward the email to your support person.

## Good to know

- The system handles around 15 enquiries per minute, far more than a typical small business receives.
- Your Google login for SmartFlow is stored securely on the server. If you change your Google password or remove access, SmartFlow stops until it is reconnected.
