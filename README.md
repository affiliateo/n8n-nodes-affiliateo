# n8n-nodes-affiliateo

This is an n8n community node. It lets you use [Affiliateo](https://affiliateo.com) in your n8n workflows.

Affiliateo runs affiliate programs for apps and businesses: people promote your app or business page,
and Affiliateo tracks their sales and pays their commission. It also handles leads, bookings, invoices,
a members feed and support.

[n8n](https://n8n.io/) is a [fair-code licensed](https://docs.n8n.io/reference/license/) workflow automation platform.

[Installation](#installation)
[Operations](#operations)
[Credentials](#credentials)
[Compatibility](#compatibility)
[Usage](#usage)
[Resources](#resources)
[Version history](#version-history)

## Installation

Follow the [installation guide](https://docs.n8n.io/integrations/community-nodes/installation/) in the n8n
community nodes documentation. The package name is `n8n-nodes-affiliateo`.

## Operations

**Affiliateo Trigger** node starts a workflow when something happens (Affiliateo sends each event 2 to 4
minutes after it happens):

- New affiliate, affiliate verified
- New sale (sale, renewal or trial), sale refunded or charged back, sale disputed, sale dispute released,
  sale restored
- New lead (form entry or booked call), booking cancelled, booking rescheduled
- Invoice created, invoice paid
- New review, new RSVP, new clip submission, new collab request

**Affiliateo** node:

- **Affiliate**: Get Many, Find by Email, Update Commission, Remove, Reactivate (storefront or any app)
- **Sale**: Get Many (sales, renewals, trials, refunds and chargebacks credited to affiliates)
- **Customer**: Get Many, Get, Find by ID, Update Note
- **Invoice**: Create (emails the bill), Get, Get Many, Resend, Void
- **Lead**: Get Many, Get, Cancel Booking, Reschedule Booking, Delete
- **Feed Post**: Create (text or a poll), Get, Get Many, Delete
- **Support Ticket**: Get Many, Get, Reply, Close, Reopen
- **Member**, **Review**: Get Many
- **Product**: Get, Get Many
- **Business**: Get Many

Results with more than 10 fields have a **Simplify** switch, on by default, that keeps the main fields.
Turn it off to get everything.

Nothing in these nodes moves money: payouts and refunds stay in the Affiliateo dashboard.

The Affiliateo node can also be used as a tool by n8n's AI Agent.

## Credentials

1. Sign in on [affiliateo.com](https://affiliateo.com), open your business dashboard, then click **API**
   in the sidebar.
2. Click **Generate API key**. Choose **Read & write** if the workflow uses the Affiliateo Trigger or makes
   changes (creating invoices, replying to tickets). The trigger needs it, since it sets up a webhook.
   Choose **Read only** only if the workflow just reads.
3. In n8n, add an **Affiliateo API** credential and paste the key.

One key works for every business you own. Each Affiliateo node then asks which **Business** to use.
Pick it from the list.

The full setup guide is at [affiliateo.com/docs/n8n](https://affiliateo.com/docs/n8n).

## Compatibility

Built with n8n's official node tools (n8n Nodes API version 1) for current n8n versions.

## Usage

**Post every new sale in Slack**: Affiliateo Trigger (New Sale) to a Slack node. Each event carries the
sale, its affiliate and its app.

**Send a bill to every new lead**: Affiliateo Trigger (New Lead) to Affiliateo (Invoice > Create), with
the lead's name and email mapped in and **Lead ID** set, so the lead's affiliate gets credit.

About the trigger:

- Each active trigger uses one of your account's webhooks (up to 10). Turning the workflow off deletes it.
- Every delivery is signed. The trigger checks the signature and refuses anything else.
- Affiliateo can only send to a public HTTPS address, so the trigger does not work on an n8n that runs
  only on your own computer.

## Resources

- [n8n community nodes documentation](https://docs.n8n.io/integrations/#community-nodes)
- [Affiliateo n8n setup guide](https://affiliateo.com/docs/n8n)
- [Affiliateo API documentation](https://affiliateo.com/docs/api)
- Support: support@affiliateo.com or [affiliateo.com](https://affiliateo.com)

## Version history

### 0.1.4

The Affiliateo Trigger's **Business** choice moved into **Options**. Leave it out for events of every
business you own, as before.

### 0.1.3

Fixed the steps for making an API key: it is made on the API page of the business dashboard, not in
Settings, and the Affiliateo Trigger needs a Read & write key. The credential now links to the n8n setup
guide.

### 0.1.2

A Simplify switch on affiliates, customers (Get), invoices, leads, members, feed posts, products and sales.

### 0.1.1

Published from GitHub Actions with npm provenance. No changes to the nodes.

### 0.1.0

First release: a trigger for 16 Affiliateo events, and actions on affiliates, sales, customers, invoices,
leads, feed posts, members, reviews, support tickets, products and businesses.
