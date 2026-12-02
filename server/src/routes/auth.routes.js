const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const pool = require("../config/database");
const registrarService = require("../services/registrar.service");

const {
  authenticateToken,
  authorizeRoles,
} = require("../middleware/auth.middleware");

const router = express.Router();

// STUDENT SELF-REGISTRATION
router.post("/register", async (req, res, next) => {
  let client;

  try {
    const { studentId, fullName, email, password } = req.body;

    if (
      !studentId?.trim() ||
      !fullName?.trim() ||
      !email?.trim() ||
      !password
    ) {
      return res.status(400).json({
        success: false,
        message: "Student ID, full name, email, and password are required.",
      });
    }

    const normalizedStudentId = studentId.trim();
    const normalizedName = fullName.trim().replace(/\s+/g, " ");
    const normalizedEmail = email.trim().toLowerCase();

    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailPattern.test(normalizedEmail)) {
      return res.status(400).json({
        success: false,
        message: "Please enter a valid email address.",
      });
    }

    if (password.length < 8) {
      return res.status(400).json({
        success: false,
        message: "Password must be at least 8 characters.",
      });
    }

    if (normalizedStudentId.length > 50) {
      return res.status(400).json({
        success: false,
        message: "Invalid Student ID.",
      });
    }

    // Verify student against Registrar records.
    let verification;

    try {
      verification =
        await registrarService.verifyStudentEligibility(normalizedStudentId);
    } catch (error) {
      if (error.code === "STUDENT_ID_REQUIRED") {
        return res.status(400).json({
          success: false,
          message: "Student ID is required.",
        });
      }

      if (error.code === "REGISTRAR_STUDENT_NOT_FOUND") {
        return res.status(404).json({
          success: false,
          message: "Student ID was not found in Registrar records.",
        });
      }

      if (error.code === "STUDENT_NOT_ELIGIBLE") {
        return res.status(403).json({
          success: false,
          message: "Only currently enrolled students can register.",
        });
      }

      console.error("Registrar verification error:", error.message);

      return res.status(503).json({
        success: false,
        message:
          "Unable to verify your student record with Registrar. Please try again later.",
      });
    }

    const registrarName = (
      verification.student.fullName ||
      verification.student.name ||
      ""
    )
      .trim()
      .replace(/\s+/g, " ")
      .toLocaleLowerCase();

    const submittedName = normalizedName.toLocaleLowerCase();

    if (!registrarName || submittedName !== registrarName) {
      return res.status(400).json({
        success: false,
        message: "The full name does not match the Registrar record.",
      });
    }

    // Begin transaction.
    client = await pool.connect();
    await client.query("BEGIN");

    // Check duplicate email.
    const existingEmail = await client.query(
      `SELECT id
       FROM public.users
       WHERE LOWER(email) = $1`,
      [normalizedEmail],
    );

    if (existingEmail.rows.length > 0) {
      await client.query("ROLLBACK");

      return res.status(409).json({
        success: false,
        message: "An account with this email already exists.",
      });
    }

    // Check duplicate Student ID.
    const existingStudent = await client.query(
      `SELECT user_id
       FROM public.student_accounts
       WHERE student_id = $1`,
      [normalizedStudentId],
    );

    if (existingStudent.rows.length > 0) {
      await client.query("ROLLBACK");

      return res.status(409).json({
        success: false,
        message: "An account is already registered with this Student ID.",
      });
    }

    // Hash password.
    const hashedPassword = await bcrypt.hash(password, 12);

    // Create student account.
    const userResult = await client.query(
      `INSERT INTO public.users
        (full_name, email, password, role)
       VALUES ($1, $2, $3, 'STUDENT')
       RETURNING id, full_name, email, role`,
      [normalizedName, normalizedEmail, hashedPassword],
    );

    const newUser = userResult.rows[0];

    // Link account to Registrar Student ID.
    await client.query(
      `INSERT INTO public.student_accounts
        (user_id, student_id)
       VALUES ($1, $2)`,
      [newUser.id, normalizedStudentId],
    );

    await client.query("COMMIT");

    return res.status(201).json({
      success: true,
      message: "Student account created successfully. You can now sign in.",
      user: {
        id: newUser.id,
        studentId: normalizedStudentId,
        fullName: newUser.full_name,
        email: newUser.email,
        role: newUser.role,
      },
    });
  } catch (error) {
    if (client) {
      try {
        await client.query("ROLLBACK");
      } catch (rollbackError) {
        console.error("Registration rollback error:", rollbackError.message);
      }
    }

    if (error.code === "23505") {
      return res.status(409).json({
        success: false,
        message: "An account with this email or Student ID already exists.",
      });
    }

    next(error);
  } finally {
    if (client) {
      client.release();
    }
  }
});

// ADMIN, STAFF, AND STUDENT LOGIN
router.post("/login", async (req, res, next) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: "Email and password are required.",
      });
    }

    if (!process.env.JWT_SECRET) {
      return res.status(500).json({
        success: false,
        message: "Authentication configuration error.",
      });
    }

    const result = await pool.query(
      `SELECT
        u.id,
        u.full_name,
        u.email,
        u.password,
        u.role,
        sa.student_id
       FROM public.users u
       LEFT JOIN public.student_accounts sa
         ON sa.user_id = u.id
       WHERE LOWER(u.email) = LOWER($1)`,
      [email.trim()],
    );

    if (result.rows.length === 0) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password.",
      });
    }

    const user = result.rows[0];

    const passwordMatch = await bcrypt.compare(password, user.password);

    if (!passwordMatch) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password.",
      });
    }

    const token = jwt.sign(
      {
        id: user.id,
        email: user.email,
        role: user.role,
      },
      process.env.JWT_SECRET,
      { expiresIn: "8h" },
    );

    return res.status(200).json({
      success: true,
      message: "Login successful.",
      token,
      user: {
        id: user.id,
        studentId: user.student_id || null,
        fullName: user.full_name,
        email: user.email,
        role: user.role,
      },
    });
  } catch (error) {
    next(error);
  }
});

// GET CURRENT LOGGED-IN USER
router.get("/me", authenticateToken, async (req, res, next) => {
  try {
    const result = await pool.query(
      `SELECT
        u.id,
        u.full_name,
        u.email,
        u.role,
        sa.student_id
       FROM public.users u
       LEFT JOIN public.student_accounts sa
         ON sa.user_id = u.id
       WHERE u.id = $1`,
      [req.user.id],
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "User account not found.",
      });
    }

    const user = result.rows[0];

    return res.status(200).json({
      success: true,
      user: {
        id: user.id,
        studentId: user.student_id || null,
        fullName: user.full_name,
        email: user.email,
        role: user.role,
      },
    });
  } catch (error) {
    next(error);
  }
});

// GET ALL LIBRARY STAFF - ADMIN ONLY
router.get(
  "/staff",
  authenticateToken,
  authorizeRoles("ADMIN"),
  async (req, res, next) => {
    try {
      const result = await pool.query(
        `SELECT id, full_name, email, role
         FROM public.users
         WHERE role = 'LIBRARY_STAFF'
         ORDER BY full_name ASC`,
      );

      return res.status(200).json({
        success: true,
        count: result.rows.length,
        data: result.rows.map((user) => ({
          id: user.id,
          fullName: user.full_name,
          email: user.email,
          role: user.role,
        })),
      });
    } catch (error) {
      next(error);
    }
  },
);

// CREATE LIBRARY STAFF - ADMIN ONLY
router.post(
  "/staff",
  authenticateToken,
  authorizeRoles("ADMIN"),
  async (req, res, next) => {
    try {
      const { fullName, email, password } = req.body;

      if (!fullName?.trim() || !email?.trim() || !password) {
        return res.status(400).json({
          success: false,
          message: "Full name, email, and password are required.",
        });
      }

      if (password.length < 8) {
        return res.status(400).json({
          success: false,
          message: "Password must be at least 8 characters.",
        });
      }

      const normalizedEmail = email.trim().toLowerCase();

      const existingUser = await pool.query(
        `SELECT id
         FROM public.users
         WHERE LOWER(email) = $1`,
        [normalizedEmail],
      );

      if (existingUser.rows.length > 0) {
        return res.status(409).json({
          success: false,
          message: "An account with this email already exists.",
        });
      }

      const hashedPassword = await bcrypt.hash(password, 12);

      const result = await pool.query(
        `INSERT INTO public.users
          (full_name, email, password, role)
         VALUES ($1, $2, $3, 'LIBRARY_STAFF')
         RETURNING id, full_name, email, role`,
        [fullName.trim(), normalizedEmail, hashedPassword],
      );

      const staff = result.rows[0];

      return res.status(201).json({
        success: true,
        message: "Library staff account created successfully.",
        data: {
          id: staff.id,
          fullName: staff.full_name,
          email: staff.email,
          role: staff.role,
        },
      });
    } catch (error) {
      if (error.code === "23505") {
        return res.status(409).json({
          success: false,
          message: "An account with this email already exists.",
        });
      }

      next(error);
    }
  },
);

module.exports = router;
