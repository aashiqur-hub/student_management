
const express = require("express");
const mongoose = require("mongoose");
const path = require("path");

const app = express();

const allowedFrontendOrigins = new Set([
    "http://localhost:5500",
    "http://127.0.0.1:5500"
]);

app.use((req, res, next) => {
    const origin = req.headers.origin;
    if (allowedFrontendOrigins.has(origin)) {
        res.setHeader("Access-Control-Allow-Origin", origin);
        res.setHeader("Vary", "Origin");
        res.setHeader("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS");
        res.setHeader("Access-Control-Allow-Headers", "Content-Type");
    }

    if (req.method === "OPTIONS") {
        return res.sendStatus(204);
    }

    next();
});

app.use(express.json());
app.use(express.static(path.join(__dirname, "..", "frontend")));

// Connect to MongoDB
mongoose.connect("mongodb://127.0.0.1:27017/college")
.then(() => console.log("MongoDB Connected"))
.catch(err => console.log(err));

// Student schema
const studentSchema = new mongoose.Schema({
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, trim: true },
    course: { type: String, required: true, trim: true }
});

const Student = mongoose.model("Student", studentSchema);

// Receive and save student data
app.post("/students", async (req, res) => {
    try {
        const student = new Student({
            name: req.body.name,
            email: req.body.email,
            course: req.body.course
        });
        await student.save();

        res.status(201).json({
            message: "Student added successfully."
        });
    } catch (error) {
        const status = error.name === "ValidationError" ? 400 : 500;
        res.status(status).json({
            message: status === 400 ? "Name, email, and course are required." : "Unable to add student."
        });
    }
});

app.get(["/students", "/studentslist"], async (req, res) => {
    try {
        const students = await Student.find();
        res.status(200).json(students);
    } catch (error) {
        res.status(500).json({
            message: "Unable to fetch students."
        });
    }
});

app.put("/students/:id", async (req, res) => {
    try {
        const student = await Student.findByIdAndUpdate(
            req.params.id,
            {
                name: req.body.name,
                email: req.body.email,
                course: req.body.course
            },
            { new: true, runValidators: true }
        );

        if (!student) {
            return res.status(404).json({ message: "Student not found." });
        }

        res.status(200).json({
            message: "Student updated successfully.",
            student
        });
    } catch (error) {
        const status = error.name === "CastError" || error.name === "ValidationError" ? 400 : 500;
        const message = error.name === "CastError"
            ? "Invalid student ID."
            : status === 400
                ? "Name, email, and course are required."
                : "Unable to update student.";
        res.status(status).json({ message });
    }
});

app.delete("/students/:id", async (req, res) => {
    try {
        const student = await Student.findByIdAndDelete(req.params.id);
        if (!student) {
            return res.status(404).json({ message: "Student not found." });
        }

        res.status(200).json({ message: "Student deleted successfully." });
    } catch (error) {
        const status = error.name === "CastError" ? 400 : 500;
        res.status(status).json({ message: status === 400 ? "Invalid student ID." : "Unable to delete student." });
    }
});

// Start server
const port = process.env.PORT || 3000;
app.listen(port, () => {
    console.log(`Server running at http://localhost:${port}`);
});
