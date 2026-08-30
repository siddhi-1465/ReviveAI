from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
import sqlite3
import os
from ml.model import model
app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/")
def home():
    return {
        "message": "Welcome to ReviveAI"
    }


@app.get("/customers")
def get_customers():

    db_path = os.path.join(os.path.dirname(__file__), "reviveai.db")
    connection = sqlite3.connect(db_path)

    connection.row_factory = sqlite3.Row

    cursor = connection.cursor()

    cursor.execute("SELECT * FROM customers")

    customers = cursor.fetchall()

    connection.close()

    return [dict(customer) for customer in customers]
@app.get("/predict")
def predict_churn(
    total_spending: float,
    failed_payments: int
):
    prediction_data = [[
        total_spending,
        failed_payments
    ]]

    probability = model.predict_proba(
        prediction_data
    )[0][1]

    if probability >= 0.7:
        risk = "HIGH"
    elif probability >= 0.4:
        risk = "MEDIUM"
    else:
        risk = "LOW"

    return {
        "churn_probability": round(probability, 2),
        "risk": risk
    }
@app.get("/recommend")
def recovery_recommendation(
    total_spending: float,
    failed_payments: int,
    churn_probability: float
):

    if churn_probability >= 0.7:

        if failed_payments >= 2:
            action = "Send Payment Reminder"
            reason = "Customer has multiple failed payments."

        else:
            action = "Offer Special Discount"
            reason = "Customer has a high probability of churn."

    elif churn_probability >= 0.4:

        action = "Send Engagement Email"
        reason = "Customer shows moderate churn risk."

    else:

        action = "No Action Required"
        reason = "Customer currently has low churn risk."

    potential_recovery = (
        total_spending * churn_probability
    )

    return {
        "action": action,
        "reason": reason,
        "potential_recovery": round(
            potential_recovery, 2
        )
    }
@app.post("/recover/{customer_id}")
def recover_customer(customer_id: int):

    db_path = os.path.join(
        os.path.dirname(__file__),
        "reviveai.db"
    )

    connection = sqlite3.connect(db_path)
    connection.row_factory = sqlite3.Row

    cursor = connection.cursor()

    cursor.execute(
        "SELECT * FROM customers WHERE id = ?",
        (customer_id,)
    )

    customer = cursor.fetchone()

    if customer is None:
        connection.close()

        return {
            "success": False,
            "message": "Customer not found"
        }

    if customer["recovery_completed"] == 1:
        connection.close()

        return {
            "success": False,
            "message": "Recovery already completed"
        }

    potential_recovery = (
        customer["total_spending"]
        * customer["churn_probability"]
        * 0.9
    )

    cursor.execute(
        """
        UPDATE customers
        SET recovered_revenue = ?,
            recovery_completed = 1
        WHERE id = ?
        """,
        (
            potential_recovery,
            customer_id
        )
    )

    connection.commit()
    connection.close()

    return {
        "success": True,
        "customer_id": customer_id,
        "recovered_revenue": round(
            potential_recovery,
            2
        ),
        "message": "Recovery action completed"
    }