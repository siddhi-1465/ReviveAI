import sqlite3
import os


# ============================================
# DATABASE PATH
# ============================================

DB_PATH = os.path.join(
    os.path.dirname(__file__),
    "reviveai.db"
)


# ============================================
# CONNECT TO DATABASE
# ============================================

connection = sqlite3.connect(DB_PATH)
cursor = connection.cursor()


# ============================================
# CREATE CUSTOMERS TABLE
# ============================================

cursor.execute("""
    CREATE TABLE IF NOT EXISTS customers (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        email TEXT NOT NULL,
        total_spending REAL DEFAULT 0,
        failed_payments INTEGER DEFAULT 0,
        churn_probability REAL DEFAULT 0,
        recovered_revenue REAL DEFAULT 0,
        recovery_completed INTEGER DEFAULT 0
    )
""")


# ============================================
# MAKE SURE RECOVERY COLUMNS EXIST
# ============================================

try:
    cursor.execute("""
        ALTER TABLE customers
        ADD COLUMN recovered_revenue REAL DEFAULT 0
    """)
except sqlite3.OperationalError:
    pass


try:
    cursor.execute("""
        ALTER TABLE customers
        ADD COLUMN recovery_completed INTEGER DEFAULT 0
    """)
except sqlite3.OperationalError:
    pass


# ============================================
# CUSTOMER DATA
# ============================================

customers = [
    (
        "Rahul",
        "rahul@gmail.com",
        48000,
        2,
        0.82
    ),
    (
        "Priya",
        "priya@gmail.com",
        32000,
        1,
        0.41
    ),
    (
        "Arjun",
        "arjun@gmail.com",
        67000,
        3,
        0.91
    ),
    (
        "Sneha",
        "sneha@gmail.com",
        25000,
        0,
        0.18
    ),
    (
        "Karan",
        "karan@gmail.com",
        54000,
        2,
        0.74
    )
]


# ============================================
# CHECK EXISTING CUSTOMERS
# ============================================

cursor.execute("""
    SELECT COUNT(*)
    FROM customers
""")

count = cursor.fetchone()[0]


# ============================================
# INSERT CUSTOMERS IF DATABASE IS EMPTY
# ============================================

if count == 0:

    cursor.executemany("""
        INSERT INTO customers (
            name,
            email,
            total_spending,
            failed_payments,
            churn_probability,
            recovered_revenue,
            recovery_completed
        )
        VALUES (?, ?, ?, ?, ?, ?, ?)
    """, [
        (
            name,
            email,
            spending,
            failed_payments,
            churn_probability,
            0,
            0
        )
        for (
            name,
            email,
            spending,
            failed_payments,
            churn_probability
        ) in customers
    ])

    print("Customer data added successfully!")

else:

    print(
        f"Database already contains {count} customers."
    )

    print(
        "No duplicate customers were added."
    )


# ============================================
# SAVE CUSTOMER DATA
# ============================================

connection.commit()


# ============================================
# RESET RECOVERY DATA
# FOR STEP 26 TESTING
# ============================================

cursor.execute("""
    UPDATE customers
    SET
        recovered_revenue = 0,
        recovery_completed = 0
""")


# ============================================
# SAVE RESET
# ============================================

connection.commit()

print("Recovery data reset successfully!")


# ============================================
# SHOW CURRENT CUSTOMER DATA
# ============================================

cursor.execute("""
    SELECT
        id,
        name,
        email,
        total_spending,
        failed_payments,
        churn_probability,
        recovered_revenue,
        recovery_completed
    FROM customers
    ORDER BY id
""")

rows = cursor.fetchall()


print("\n============================================")
print("CURRENT CUSTOMER DATA")
print("============================================")

for row in rows:
    print(row)


# ============================================
# CLOSE DATABASE
# ============================================

connection.close()

print("\nDatabase connection closed.")
print("add_data.py completed successfully!")