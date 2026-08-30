import { useEffect, useMemo, useState } from "react";
import "./App.css";

const API_BASE = "http://127.0.0.1:8000";

function App() {
  // ==========================================
  // STATE
  // ==========================================

  const [customers, setCustomers] = useState([]);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [analyzingId, setAnalyzingId] = useState(null);
  const [recommendations, setRecommendations] = useState({});

  const [recoveringId, setRecoveringId] = useState(null);

  const [recoveryMessage, setRecoveryMessage] = useState({});


  // ==========================================
  // FORMAT CURRENCY
  // ==========================================

  const formatCurrency = (value) => {
    return `₹${Number(value || 0).toLocaleString("en-IN", {
      maximumFractionDigits: 0,
    })}`;
  };


  // ==========================================
  // GET CUSTOMERS
  // ==========================================

  const fetchCustomers = async () => {
    try {
      setError("");

      const response = await fetch(`${API_BASE}/customers`);

      if (!response.ok) {
        throw new Error("Failed to fetch customers");
      }

      const data = await response.json();

      setCustomers(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error("Customer fetch error:", err);
      setError(
        "Unable to connect to the backend. Make sure FastAPI is running."
      );
    } finally {
      setLoading(false);
    }
  };


  // ==========================================
  // LOAD CUSTOMERS ON START
  // ==========================================

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchCustomers();
    }, 0);

    return () => clearTimeout(timer);
  }, []);


  // ==========================================
  // RISK LEVEL
  // ==========================================

  const getRiskLevel = (probability) => {
    const value = Number(probability || 0);

    if (value >= 0.7) {
      return "high";
    }

    if (value >= 0.4) {
      return "medium";
    }

    return "low";
  };


  // ==========================================
  // RISK TEXT
  // ==========================================

  const getRiskText = (probability) => {
    const risk = getRiskLevel(probability);

    if (risk === "high") {
      return "HIGH RISK";
    }

    if (risk === "medium") {
      return "MEDIUM RISK";
    }

    return "LOW RISK";
  };


  // ==========================================
  // FILTER CUSTOMERS
  // ==========================================

  const filteredCustomers = useMemo(() => {
    const searchValue = search.trim().toLowerCase();

    return customers.filter((customer) => {
      const matchesSearch =
        !searchValue ||
        String(customer.name || "")
          .toLowerCase()
          .includes(searchValue) ||
        String(customer.email || "")
          .toLowerCase()
          .includes(searchValue);

      const risk = getRiskLevel(customer.churn_probability);

      const matchesFilter =
        filter === "all" ||
        (filter === "high" && risk === "high") ||
        (filter === "medium" && risk === "medium") ||
        (filter === "low" && risk === "low");

      return matchesSearch && matchesFilter;
    });
  }, [customers, search, filter]);


  // ==========================================
  // DASHBOARD CALCULATIONS
  // ==========================================

  const revenueAtRisk = customers.reduce((total, customer) => {
    if (Number(customer.recovery_completed) === 1) {
      return total;
    }

    const spending = Number(customer.total_spending || 0);
    const churn = Number(customer.churn_probability || 0);

    return total + spending * churn;
  }, 0);


  const customersAtRisk = customers.filter((customer) => {
    return (
      Number(customer.recovery_completed) !== 1 &&
      Number(customer.churn_probability || 0) >= 0.7
    );
  }).length;


  const failedPayments = customers.reduce((total, customer) => {
    return total + Number(customer.failed_payments || 0);
  }, 0);


  const revenueRecovered = customers.reduce((total, customer) => {
    return total + Number(customer.recovered_revenue || 0);
  }, 0);


  // ==========================================
  // AI ANALYZE CUSTOMER
  // ==========================================

  const analyzeCustomer = async (customer) => {
    setAnalyzingId(customer.id);

    try {
      const response = await fetch(
        `${API_BASE}/recommend?customer_id=${customer.id}`
      );

      if (!response.ok) {
        throw new Error("Recommendation API failed");
      }

      const data = await response.json();

      let recommendation = "";

      if (typeof data === "string") {
        recommendation = data;
      } else if (data.recommendation) {
        recommendation = data.recommendation;
      } else if (data.message) {
        recommendation = data.message;
      } else {
        recommendation = JSON.stringify(data);
      }

      setRecommendations((previous) => ({
        ...previous,
        [customer.id]: recommendation,
      }));
    } catch (err) {
      console.error("Recommendation error:", err);

      // Fallback recommendation so the UI still works
      const risk = getRiskLevel(customer.churn_probability);

      let fallback = "";

      if (risk === "high") {
        fallback =
          "High churn risk detected. Recommend immediate recovery outreach and a targeted payment retry.";
      } else if (risk === "medium") {
        fallback =
          "Medium churn risk detected. Recommend a payment reminder and personalized retention offer.";
      } else {
        fallback =
          "Low churn risk detected. Continue monitoring the customer and use a standard payment reminder if required.";
      }

      setRecommendations((previous) => ({
        ...previous,
        [customer.id]: fallback,
      }));
    } finally {
      setAnalyzingId(null);
    }
  };


  // ==========================================
  // RECOVERY ACTION
  // ==========================================

  const handleRecovery = async (customer) => {
    if (Number(customer.recovery_completed) === 1) {
      return;
    }

    setRecoveringId(customer.id);

    try {
      const response = await fetch(
        `${API_BASE}/recover/${customer.id}`,
        {
          method: "POST",
          headers: {
            Accept: "application/json",
          },
        }
      );

      if (!response.ok) {
        throw new Error("Recovery request failed");
      }

      const data = await response.json();

      setRecoveryMessage((previous) => ({
        ...previous,
        [customer.id]:
          data.message || "Recovery action completed successfully.",
      }));

      // IMPORTANT:
      // Reload data from SQLite after recovery.
      await fetchCustomers();
    } catch (err) {
      console.error("Recovery error:", err);

      setRecoveryMessage((previous) => ({
        ...previous,
        [customer.id]:
          "Recovery failed. Please check that the backend is running.",
      }));
    } finally {
      setRecoveringId(null);
    }
  };


  // ==========================================
  // REFRESH CUSTOMERS
  // ==========================================

  const refreshCustomers = async () => {
    setLoading(true);
    await fetchCustomers();
  };


  // ==========================================
  // LOADING SCREEN
  // ==========================================

  if (loading) {
    return (
      <div className="app">
        <header className="header">
          <h1>ReviveAI</h1>
          <p>AI Revenue Recovery Platform</p>
        </header>

        <div className="loading">
          Loading customers...
        </div>
      </div>
    );
  }


  // ==========================================
  // MAIN UI
  // ==========================================

  return (
    <div className="app">

      {/* ======================================
          HEADER
      ====================================== */}

      <header className="header">
        <h1>ReviveAI</h1>
        <p>AI Revenue Recovery Platform</p>
      </header>


      {/* ======================================
          ERROR
      ====================================== */}

      {error && (
        <div className="error-message">
          {error}
        </div>
      )}


      {/* ======================================
          DASHBOARD
      ====================================== */}

      <section className="dashboard">

        <div className="stat-card">
          <h3>💰 Revenue at Risk</h3>

          <div className="stat-value">
            {formatCurrency(revenueAtRisk)}
          </div>
        </div>


        <div className="stat-card">
          <h3>⚠️ Customers at Risk</h3>

          <div className="stat-value">
            {customersAtRisk}
          </div>
        </div>


        <div className="stat-card">
          <h3>❌ Failed Payments</h3>

          <div className="stat-value">
            {failedPayments}
          </div>
        </div>


        <div className="stat-card">
          <h3>✅ Revenue Recovered</h3>

          <div className="stat-value">
            {formatCurrency(revenueRecovered)}
          </div>
        </div>

      </section>


      {/* ======================================
          CUSTOMERS
      ====================================== */}

      <section className="customers-section">

        <h2>Customers</h2>


        {/* SEARCH */}

        <div className="search-container">
          <input
            type="text"
            placeholder="🔍 Search customer by name or email..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </div>


        {/* FILTER BUTTONS */}

        <div className="filter-buttons">

          <button
            className={`filter-btn ${
              filter === "all" ? "active" : ""
            }`}
            onClick={() => setFilter("all")}
          >
            All Customers
          </button>


          <button
            className={`filter-btn ${
              filter === "high" ? "active" : ""
            }`}
            onClick={() => setFilter("high")}
          >
            🔴 High Risk
          </button>


          <button
            className={`filter-btn ${
              filter === "medium" ? "active" : ""
            }`}
            onClick={() => setFilter("medium")}
          >
            🟡 Medium Risk
          </button>


          <button
            className={`filter-btn ${
              filter === "low" ? "active" : ""
            }`}
            onClick={() => setFilter("low")}
          >
            🟢 Low Risk
          </button>

        </div>


        {/* REFRESH */}

        <div className="refresh-container">

          <button
            className="refresh-btn"
            onClick={refreshCustomers}
            disabled={loading}
          >
            🔄 Refresh Customers
          </button>

        </div>


        {/* ====================================
            CUSTOMER LIST
        ==================================== */}

        <div className="customer-list">

          {filteredCustomers.length === 0 ? (

            <div className="no-customers">
              No customers found.
            </div>

          ) : (

            filteredCustomers.map((customer) => {

              const risk = getRiskLevel(
                customer.churn_probability
              );

              const recovered =
                Number(customer.recovery_completed) === 1;

              const isAnalyzing =
                analyzingId === customer.id;

              const isRecovering =
                recoveringId === customer.id;

              const recommendation =
                recommendations[customer.id];


              return (
                <div
                  className="customer-card"
                  key={customer.id}
                >

                  {/* CUSTOMER NAME */}

                  <h3 className="customer-name">
                    {customer.name}
                  </h3>


                  {/* CUSTOMER DETAILS */}

                  <p>
                    <strong>Email:</strong>{" "}
                    {customer.email}
                  </p>


                  <p>
                    <strong>Total Spending:</strong>{" "}
                    {formatCurrency(
                      customer.total_spending
                    )}
                  </p>


                  <p>
                    <strong>Failed Payments:</strong>{" "}
                    {customer.failed_payments}
                  </p>


                  <p>
                    <strong>ML Churn Probability:</strong>{" "}
                    {Math.round(
                      Number(
                        customer.churn_probability || 0
                      ) * 100
                    )}
                    %
                  </p>


                  {/* =================================
                      RISK BADGE
                  ================================= */}

                  <div
                    className={`risk-badge ${risk}`}
                  >
                    {risk === "high" && "🔴"}
                    {risk === "medium" && "🟡"}
                    {risk === "low" && "🟢"}

                    {" "}
                    {getRiskText(
                      customer.churn_probability
                    )}
                  </div>


                  {/* =================================
                      AI RECOMMENDATION
                  ================================= */}

                  <div className="recommendation-box">

                    <h3>
                      🤖 AI Recovery Recommendation
                    </h3>


                    <button
                      className="analyze-btn"
                      onClick={() =>
                        analyzeCustomer(customer)
                      }
                      disabled={isAnalyzing}
                    >
                      {isAnalyzing
                        ? "🔄 Analyzing..."
                        : "🔍 Analyze Customer"}
                    </button>


                    {recommendation && (
                      <div className="recommendation-details">
                        <p>
                          <strong>Recommendation:</strong>
                        </p>

                        <p>
                          {recommendation}
                        </p>
                      </div>
                    )}


                    {isAnalyzing && (
                      <div className="analyzing">
                        AI is analyzing customer risk...
                      </div>
                    )}

                  </div>


                  {/* =================================
                      RECOVERY STATUS
                  ================================= */}

                  {recovered ? (

                    <>
                      <div className="recovery-completed">
                        ✅ Recovery Completed
                      </div>


                      <div className="recovered-amount">
                        💰{" "}
                        {formatCurrency(
                          customer.recovered_revenue
                        )}{" "}
                        recovered
                      </div>
                    </>

                  ) : (

                    <button
                      className="recovery-btn"
                      onClick={() =>
                        handleRecovery(customer)
                      }
                      disabled={isRecovering}
                    >
                      {isRecovering
                        ? "🔄 Processing Recovery..."
                        : "🚀 Take Recovery Action"}
                    </button>

                  )}


                  {/* RECOVERY MESSAGE */}

                  {recoveryMessage[customer.id] && (
                    <div className="recovery-message">
                      {recoveryMessage[customer.id]}
                    </div>
                  )}

                </div>
              );
            })
          )}

        </div>

      </section>


      {/* ======================================
          RECOVERY HISTORY
      ====================================== */}

      <section className="recovery-history">

        <h2>Recovery History</h2>


        <div className="history-table-wrapper">

          <table className="history-table">

            <thead>
              <tr>
                <th>Customer</th>
                <th>Status</th>
                <th>Recovered Revenue</th>
              </tr>
            </thead>


            <tbody>

              {customers.map((customer) => {

                const recovered =
                  Number(customer.recovery_completed) === 1;

                return (
                  <tr key={customer.id}>

                    <td>
                      {customer.name}
                    </td>


                    <td>
                      {recovered ? (
                        <span className="history-completed">
                          ✅ Completed
                        </span>
                      ) : (
                        <span className="history-pending">
                          ⏳ Pending
                        </span>
                      )}
                    </td>


                    <td>
                      {formatCurrency(
                        customer.recovered_revenue
                      )}
                    </td>

                  </tr>
                );
              })}

            </tbody>

          </table>

        </div>

      </section>

    </div>
  );
}

export default App;