const mongoose = require("mongoose");

const IssueSchema = new mongoose.Schema({
  bookId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Book"
  },
  issuedTo: {
    type: String,
    required: true
  },
  idProofType: {
    type: String,
    required: true
  },
  idProofNumber: {
    type: String,
    required: true
  },
  issueDate: {
    type: Date,
    required: true
  },
  returnDate: {
    type: Date,
    required: true
  }
});

module.exports = mongoose.model("Issue", IssueSchema);
