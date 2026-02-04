const express = require("express");
const router = express.Router();

const firebaseDB = require("../firebase"); // 🔥 Firebase Firestore
const Book = require("../models/Book");
const Issue = require("../models/Issue");

/* ---------------- ADD BOOK ---------------- */
router.post("/add-book", async (req, res) => {
  try {
    const book = new Book(req.body);
    await book.save();

    // 🔥 Firebase realtime availability add
    await firebaseDB
      .collection("bookAvailability")
      .doc(book._id.toString())
      .set({
        title: book.title,
        availableCopies: book.availableCopies
      });

    res.json({ message: "Book Added Successfully" });
  } catch (err) {
    res.status(500).json({ error: "Add book failed" });
  }
});

/* ---------------- GET ALL BOOKS ---------------- */
router.get("/books", async (req, res) => {
  try {
    const books = await Book.find();
    res.json(books);
  } catch {
    res.status(500).json({ error: "Failed to fetch books" });
  }
});

/* ---------------- ISSUE BOOK ---------------- */
router.post("/issue-book", async (req, res) => {
  try {
    const {
      bookId,
      issuedTo,
      idProofType,
      idProofNumber,
      issueDate,
      returnDate
    } = req.body;

    // 1️⃣ issue record
    const issue = new Issue({
      bookId,
      issuedTo,
      idProofType,
      idProofNumber,
      issueDate,
      returnDate
    });
    await issue.save();

    // 2️⃣ availableCopies -1
    const book = await Book.findByIdAndUpdate(
      bookId,
      { $inc: { availableCopies: -1 } },
      { new: true }
    );

    // 🔥 Firebase update
    await firebaseDB
      .collection("bookAvailability")
      .doc(book._id.toString())
      .update({
        availableCopies: book.availableCopies
      });

    res.json({ message: "Book Issued Successfully" });
  } catch {
    res.status(500).json({ error: "Issue failed" });
  }
});

/* -------- AGGREGATION: MOST ISSUED BOOKS -------- */
router.get("/report/most-issued", async (req, res) => {
  try {
    const report = await Issue.aggregate([
      {
        $match: {} // filter (all records)
      },
      {
        $group: {
          _id: "$bookId",
          totalIssued: { $sum: 1 }
        }
      }
    ]);

    res.json(report);
  } catch {
    res.status(500).json({ error: "Aggregation failed" });
  }
});

/* ---------------- PENDING RETURNS WITH FINE ---------------- */
router.get("/pending-returns", async (req, res) => {
  try {
    const today = new Date();
    const issues = await Issue.find().populate("bookId");

    const result = issues.map((i) => {
      const returnDate = new Date(i.returnDate);
      const diffTime = today - returnDate;
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

      return {
        ...i._doc,
        status: diffDays > 0 ? "OVERDUE" : "ACTIVE",
        fine: diffDays > 0 ? diffDays * 20 : 0
      };
    });

    res.json(result);
  } catch {
    res.status(500).json({ error: "Failed to fetch pending returns" });
  }
});

/* ---------------- RETURN BOOK ---------------- */
router.post("/return-book/:id", async (req, res) => {
  try {
    const issue = await Issue.findById(req.params.id);

    if (!issue) {
      return res.status(404).json({ error: "Record not found" });
    }

    // 1️⃣ availableCopies +1
    const book = await Book.findByIdAndUpdate(
      issue.bookId,
      { $inc: { availableCopies: 1 } },
      { new: true }
    );

    // 🔥 Firebase update
    await firebaseDB
      .collection("bookAvailability")
      .doc(book._id.toString())
      .update({
        availableCopies: book.availableCopies
      });

    // 2️⃣ issue record delete
    await Issue.findByIdAndDelete(req.params.id);

    res.json({ message: "Book Returned Successfully" });
  } catch {
    res.status(500).json({ error: "Return failed" });
  }
});

module.exports = router;
