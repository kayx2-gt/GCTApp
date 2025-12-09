//adminpannel.jsx
import React, { useState, useEffect } from "react"; 
import AdminModal from "../Components/AdminLogin";
import "../LibraryInv.css";
import API_URL from "../config";

import ExportEnrollment from "../Components/ExportEnrollment";

export default function AdminPanel() {
  const [isAdmin, setIsAdmin] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [enrollments, setEnrollments] = useState([]);
  const [logoBase64, setLogoBase64] = useState(""); // Store logo as base64

  // -------------------------------
  // ADMIN LOGIN CHECK
  // -------------------------------
  useEffect(() => {
    const savedAdmin = localStorage.getItem("isAdmin");
    if (savedAdmin === "true") {
      setIsAdmin(true);
    } else {
      setIsModalOpen(true);
    }
  }, []);

  const closeModal = () => {
    setIsModalOpen(false);
    const savedAdmin = localStorage.getItem("isAdmin");
    if (savedAdmin === "true") {
      setIsAdmin(true);
    } else {
      setIsAdmin(false);
    }
  };

  // -------------------------------
  // FETCH ENROLLMENTS
  // -------------------------------
  const fetchEnrollments = async () => {
    try {
      const res = await fetch(`${API_URL}/api/enrollments`);
      const data = await res.json();
      setEnrollments(data);
    } catch (err) {
      console.error("Error fetching enrollments:", err);
    }
  };

  useEffect(() => {
    if (isAdmin) fetchEnrollments();
  }, [isAdmin]);

  // -------------------------------
  // FETCH LOGO AS BASE64
  // -------------------------------
  useEffect(() => {
    fetch("/Assets/GCT-Logo3.png")
      .then(res => res.blob())
      .then(blob => {
        const reader = new FileReader();
        reader.readAsDataURL(blob);
        reader.onloadend = () => setLogoBase64(reader.result);
      });
  }, []);

  // -------------------------------
  // UI
  // -------------------------------
  return (
    <div className="libraryInv-body">
      <AdminModal isOpen={isModalOpen} closeModal={closeModal} />

      {isAdmin ? (
        <>
          <div className="admin-navbar">
            <div id="admin">
              <button onClick={() => setIsModalOpen(true)} className="nav-link-like">
                <img src="/Assets/manager.png" alt="Admin" />
              </button>
            </div>
            <div className="admin-nav">
              <div>
                <a href="/BookInventory" target="_blank" rel="noopener noreferrer" className="admin-nav-btn">📚 Book Inventory</a>
              </div>
              <div>
                <a href="/StudentUser" target="_blank" rel="noopener noreferrer" className="admin-nav-btn">👨‍🎓 Student User</a>
              </div>
            </div>

          </div>

          <div className="libheader">
            <h1>Enrollment Records</h1>
            <img src="/Assets/GCT-Logo3.png" alt="Logo" />
          </div>

          <div className="table-wrapper">
            <table className="books-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Student Name</th>
                  <th>DOB</th>
                  <th>Sex</th>
                  <th>Course</th>
                  <th>Year</th>
                  <th>Semester</th>
                  <th>Email</th>
                  <th>Guardian</th>
                  <th>Payment Mode</th>
                  <th>Payment Type</th>
                  <th>Amount</th>
                  <th>Export</th>
                </tr>
              </thead>

              <tbody>
                {enrollments.map((e) => (
                  <tr key={e.id}>
                    <td>{e.id}</td>
                    <td>{`${e.lastName}, ${e.firstName} ${e.middleName}`}</td>
                    <td>{e.dob}</td>
                    <td>{e.sex}</td>
                    <td>{e.course}</td>
                    <td>{e.yearLevel}</td>
                    <td>{e.semester}</td>
                    <td>{e.email}</td>
                    <td>
                      {`${e.guardianLastName}, ${e.guardianFirstName} (${e.guardianEmail})`}
                      <br />📞 {e.guardianContact}
                    </td>
                    <td>{e.paymentMode === "1" ? "Cash" : e.paymentMode === "2" ? "Card" : "Gcash"}</td>
                    <td>{e.paymentType === "1" ? "Fully Paid" : "Installment"}</td>
                    <td>{e.amount}</td>

                    <td>
                      {/* 🔥 Use ExportEnrollment component */}
                      <ExportEnrollment 
                          enrollment={e}
                          logoBase64={logoBase64}
                          formImageUrl={"/Assets/enrollment_form.png"}
                      />
                    </td>
                  </tr>
                ))}

                {enrollments.length === 0 && (
                  <tr>
                    <td colSpan="13" className="empty-msg">No enrollment data submitted yet.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </>
      ) : (
        !isModalOpen && <p>Redirecting to login...</p>
      )}
    </div>
  );
}
