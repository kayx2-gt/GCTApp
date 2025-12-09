import Navbar from "../Components/Navbar";
import React, { useEffect, useState, useRef } from "react";
import "../Library.css";
import API_URL from "../config";
import BookRow from "../Components/BookRow"; 
import StudentStatusPanel from "../Components/StudentStatusPanel";
import LibraryPopup from "../Components/LibraryPopup";   // <-- ADD THIS

export default function Library() {
  const [books, setBooks] = useState([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchField, setSearchField] = useState("title");
  const [expanded, setExpanded] = useState(null);
  const [user, setUser] = useState(null);
  const [studentRequests, setStudentRequests] = useState([]);
  const [feedbackMessage, setFeedbackMessage] = useState("");
  const [selectedBook, setSelectedBook] = useState(null);   // <-- ADD THIS

  const libraryContentRef = useRef(null);
  const scrollRefs = useRef({});

  useEffect(() => {
    if (!user) return;
    fetch(`${API_URL}/api/borrow/history/${user.id}`)
      .then((res) => res.json())
      .then((data) => {
        if (Array.isArray(data)) setStudentRequests(data);
      })
      .catch((err) => console.error("Error fetching student requests:", err));
  }, [user]);

  useEffect(() => {
    if (!feedbackMessage) return;

    const timer = setTimeout(() => {
      setFeedbackMessage("");
    }, 3000); // 3 seconds

    return () => clearTimeout(timer);
  }, [feedbackMessage]);

  // Load logged-in user
  useEffect(() => {
    const storedUser = localStorage.getItem("student");
    if (storedUser) setUser(JSON.parse(storedUser));
  }, []);

  // Fetch all books
  useEffect(() => {
    fetch(`${API_URL}/api/books`)
      .then((res) => res.json())
      .then((data) => setBooks(data))
      .catch((err) => console.error("Error fetching books:", err));
  }, []);

  // Open popup from BookRow
  const handleOpenPopup = (book) => {
    setSelectedBook(book);
  };

  // Borrow inside popup
  const handleBorrowRequest = async (id) => {
    if (!user) {
      setFeedbackMessage("⚠️ Please log in to request a borrow.");
      return;
    }
    try {
      const res = await fetch(`${API_URL}/api/borrow/request/${id}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ studentId: user.id }),
      });
      const data = await res.json();
      setFeedbackMessage(data.message || "Borrow request sent!");

      if (data.success && user?.id) {
        const updatedRes = await fetch(`${API_URL}/api/borrow/history/${user.id}`);
        const updatedData = await updatedRes.json();
        if (Array.isArray(updatedData)) setStudentRequests(updatedData);
      }
    } catch (err) {
      console.error("Borrow request error:", err);
      setFeedbackMessage("⚠️ An error occurred while sending your request.");
    }
  };

  const handleAlphabetClick = (e, letter) => {
    e.preventDefault();
    const target = document.getElementById(`letter-${letter}`);
    if (target && libraryContentRef.current) {
      libraryContentRef.current.scrollTo({
        top: target.offsetTop,
        behavior: "smooth",
      });
    }
  };

  const smoothScroll = (element, target, duration = 400) => {
    const start = element.scrollLeft;
    const change = target - start;
    const linear = (t) => t;

    const animateScroll = (currentTime, startTime) => {
      if (!startTime) startTime = currentTime;
      const elapsed = currentTime - startTime;
      const progress = Math.min(elapsed / duration, 1);
      element.scrollLeft = start + change * linear(progress);
      if (progress < 1) requestAnimationFrame((time) => animateScroll(time, startTime));
    };

    requestAnimationFrame((time) => animateScroll(time));
  };

  const scrollRow = (letter, direction) => {
    const row = scrollRefs.current[letter];
    if (!row) return;
    const scrollAmount = direction === "left" ? -300 : 300;
    const targetScroll = row.scrollLeft + scrollAmount;
    smoothScroll(row, targetScroll, 400);
  };

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const sortedBooks = [...books].sort((a, b) => a.title.localeCompare(b.title));

  const filteredBooks = sortedBooks.filter((book) => {
    if (!normalizedQuery) return true;
    const value = (book[searchField] || "").toString().toLowerCase();
    return value.includes(normalizedQuery);
  });

  const groupedBooks = filteredBooks.reduce((acc, book) => {
    const firstChar = book.title?.trim().charAt(0).toUpperCase();

    // Check if A–Z
    const isLetter = /^[A-Z]$/.test(firstChar);

    // If number or special character, group to #
    const key = isLetter ? firstChar : "#";

    if (!acc[key]) acc[key] = [];
    acc[key].push(book);

    return acc;
  }, {});


  return (
    <div className="library-body">
      <Navbar />

      <div className="fixed-side-bar">
        <div className="left-sidebar">
          <div className="search-bar">
            <select value={searchField} onChange={(e) => setSearchField(e.target.value)}>
              <option value="title">Title</option>
              <option value="author">Author</option>
              <option value="id">Book ID</option>
            </select>
            <input
              type="text"
              placeholder={`Search by ${searchField}...`}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>

          <div className="student-status-wrapper">
            <StudentStatusPanel
              feedbackMessage={feedbackMessage}
              studentRequests={studentRequests}
            />
          </div>
        </div>

        <div className="alphabet-guide">
          {["#", ...Array.from("ABCDEFGHIJKLMNOPQRSTUVWXYZ")].map(letter => (
            <a
              key={letter}
              href={`#letter-${letter}`}
              className="alphabet-link"
              onClick={(e) => handleAlphabetClick(e, letter)}
            >
              {letter}
            </a>
          ))}
        </div>
      </div>

      <div className="library-container">
        <div className="library-content" ref={libraryContentRef}>
          {Object.keys(groupedBooks).length > 0 ? (
            Object.keys(groupedBooks)
            .sort((a, b) => {
              if (a === "#") return -1;
              if (b === "#") return 1;
              return a.localeCompare(b);
            })
            .map(letter => (
              <div key={letter} id={`letter-${letter}`} className="letter-section">
                <h2 className="letter-heading">{letter}</h2>
                <BookRow
  letter={letter}
  books={groupedBooks[letter]}
  scrollRow={scrollRow}
  scrollRefs={scrollRefs}
  expanded={expanded}
  setExpanded={setExpanded}
  handleBorrow={handleBorrowRequest} // actual borrow action (API)
  openPopup={handleOpenPopup}        // open popup when card clicked
/>
              </div>
            ))
          ) : <p className="no-books">No books found.</p>}
        </div>
      </div>

      {/* ✅ POPUP IS INSERTED HERE */}
      {selectedBook && (
        <LibraryPopup
          book={selectedBook}
          onClose={() => setSelectedBook(null)}
          onBorrow={handleBorrowRequest}
        />
      )}
      {/* Mobile feedback toast */}
      {feedbackMessage && (
        <div className={`feedback-toast show`}>
          {feedbackMessage}
        </div>
      )}

    </div>
  );
}