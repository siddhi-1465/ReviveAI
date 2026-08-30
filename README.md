# ReviveAI 🚀

## AI Revenue Recovery Platform

ReviveAI is an AI-powered revenue recovery platform designed to help businesses identify customers at risk of churn, analyze failed payments, and prioritize recovery actions.

The platform combines **Machine Learning, FastAPI, SQLite, and React** to provide a simple dashboard for monitoring customer risk and recovered revenue.

---

## 🎯 Project Objective

The main objective of ReviveAI is to reduce revenue loss caused by:

- Failed customer payments
- High customer churn probability
- Customers who are at risk of leaving
- Delayed or missed recovery actions

ReviveAI analyzes customer information and categorizes customers based on their risk level so that businesses can focus their recovery efforts on the customers who need them most.

---

## ✨ Key Features

### 📊 Revenue Dashboard

The dashboard provides an overview of:

- Revenue at Risk
- Customers at Risk
- Failed Payments
- Revenue Recovered

This gives businesses a quick view of their current revenue recovery situation.

### 👥 Customer Management

The platform displays customer information including:

- Customer Name
- Email
- Total Spending
- Failed Payments
- ML Churn Probability
- Customer Risk Level

### 🔍 Customer Search

Users can search customers by:

- Name
- Email

This makes it easier to find and analyze individual customers.

### 🚦 Risk Classification

Customers are categorized into three risk levels:

- 🔴 High Risk
- 🟡 Medium Risk
- 🟢 Low Risk

The classification is based on the customer's churn probability and payment-related information.

### 🤖 AI Recovery Recommendation

ReviveAI provides an AI-based recovery recommendation for customers.

The recommendation feature helps identify customers who require recovery attention and supports prioritization of recovery actions.

### 💰 Revenue Recovery Tracking

The platform tracks recovered revenue for customers.

Once recovery is completed, the dashboard displays:

- Recovery Completed status
- Recovered Revenue amount

The total recovered revenue is also reflected in the main dashboard.

### 🔄 Customer Refresh

The dashboard provides a refresh option to retrieve the latest customer data from the backend.

---

## 🏗️ System Architecture

ReviveAI consists of three main components:

```text
                ┌─────────────────────────┐
                │        React UI         │
                │      Frontend           │
                └────────────┬────────────┘
                             │
                             │ API Requests
                             ▼
                ┌─────────────────────────┐
                │        FastAPI          │
                │        Backend          │
                └────────────┬────────────┘
                             │
                ┌────────────┴────────────┐
                │                         │
                ▼                         ▼
        ┌───────────────┐       ┌────────────────┐
        │    SQLite    │       │ Machine        │
        │   Database   │       │ Learning Model │
        └───────────────┘       └────────────────┘
