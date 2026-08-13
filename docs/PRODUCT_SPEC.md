# Product Specification

## Product

Get Paid Copilot

## Target user

Owner, controller, or AR manager at a small commercial subcontractor.

Initial demo persona:

- 5–50 employees
- active commercial projects
- recurring unpaid invoices
- uses spreadsheets/email/accounting software
- no desire for another full construction-management suite

## Problem

Subcontractors frequently have to manually trace:

- invoices
- pay applications
- contract requirements
- change orders
- waivers
- email conversations

to understand why payment has not arrived.

The MVP turns that investigation into a repeatable workflow.

## Core promise

> **Find the invoices most likely to get stuck—and tell me what to do next.**

## Primary user story

As a subcontractor owner/AR manager, I want to select an unpaid invoice and immediately see:

- what is known
- what is unresolved
- what evidence supports each finding
- what might be delaying payment
- what I should do next
- a draft message I can review and send myself

## Core distinction

### Facts

Deterministically extracted or seeded values.

### Findings

Deterministic rule results derived from facts.

### Interpretation

AI explanation of the findings.

### Action

Human-oriented recommendation based on findings.

### Draft

A conservative communication prepared for human review.

## Primary screen

A three-column investigation workspace.

### Left: Facts

Show:

- invoice number
- project
- vendor
- amount
- invoice date
- due date
- days overdue
- payment status
- referenced change order
- waiver requirement/status

### Center: Investigation

Show:

- risk level
- concise diagnostic summary
- explicit causality status
- findings
- evidence cards

### Right: Resolution

Show:

- recommended next action
- Generate Draft button
- editable draft email
- Copy Email button

## UX principle

The user should never have to trust a black box.

Every important conclusion should be traceable to a source record.

## Legal/product boundary

This is not a legal product.

The application may organize contract/document facts and surface potential administrative payment blockers.

It must not:

- provide legal advice
- calculate or guarantee lien rights
- advise that a legal deadline has been satisfied
- autonomously prepare/file legal notices
- assert legal conclusions

If a future version adds jurisdiction-specific legal workflows, that must be a separate reviewed product scope.
