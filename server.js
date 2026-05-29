const express = require("express");
const cors = require("cors");
const jwt = require("jsonwebtoken");

const db = require("./db");

const app = express();

app.use(cors());
app.use(express.json());

const SECRET_KEY = "sukcaffe_secret_key";

/* Home Route */
app.get("/", (req, res) => {
    res.send("SUK Caffe Server Running");
});

/* ================= REGISTER ================= */

app.post("/register", (req, res) => {

    const {
        fullname,
        username,
        email,
        phone,
        password,
        address
    } = req.body;

    const checkSql = `
        SELECT * FROM registration
        WHERE username = ? OR email = ?
    `;

    db.query(checkSql, [username, email], (err, result) => {

        if (err) {
            return res.json({
                success: false,
                message: "Database Error"
            });
        }

        if (result.length > 0) {
            return res.json({
                success: false,
                message: "User already exists"
            });
        }

        const sql = `
            INSERT INTO registration
            (fullname, username, email, phone, password, address)
            VALUES (?, ?, ?, ?, ?, ?)
        `;

        db.query(
            sql,
            [fullname, username, email, phone, password, address],
            (err, result) => {

                if (err) {
                    return res.json({
                        success: false,
                        message: "Registration Failed"
                    });
                }

                res.json({
                    success: true,
                    message: "Registration Successful"
                });

            }
        );

    });

});

/* ================= LOGIN ================= */

app.post("/login", (req, res) => {

    const { username, password } = req.body;

    const sql = `
        SELECT * FROM registration
        WHERE (username = ? OR email = ?)
        AND password = ?
    `;

    db.query(sql, [username, username, password], (err, result) => {

        if (err) {
            return res.json({
                success: false,
                message: "Database Error"
            });
        }

        if (result.length > 0) {

            const user = result[0];

            // Create Token
            const token = jwt.sign(
                {
                    id: user.id,
                    username: user.username,
                    role: user.role

                },
                SECRET_KEY,
                {
                    expiresIn: "1d"
                }
            );

            res.json({
                success: true,
                message: "Login Successful",
                token: token,
                user: {
                    id: user.id,
                    username: user.username,
                    role: user.role
                }
            });

        } else {

            res.json({
                success: false,
                message: "Invalid Username or Password"
            });

        }

    });

});

function verifyAdmin(req, res, next){

    if(req.user.role !== "admin"){

        return res.status(403).json({
            success: false,
            message: "Admin Access Only"
        });

    }

    next();

}

app.get("/admin/orders", verifyToken, verifyAdmin, (req, res) => {

    const sql = `
        SELECT * FROM orders
        ORDER BY created_at DESC
    `;

    db.query(sql, (err, result) => {

        if(err){

            return res.json({
                success: false,
                message: "Database Error"
            });

        }

        res.json({
            success: true,
            orders: result
        });

    });

});

/* ================= JWT MIDDLEWARE ================= */

function verifyToken(req, res, next) {

    const authHeader = req.headers["authorization"];

    if (!authHeader) {

        return res.status(401).json({
            success: false,
            message: "Access Denied. No Token"
        });

    }

    const token = authHeader.split(" ")[1];

    jwt.verify(token, SECRET_KEY, (err, decoded) => {

        if (err) {

            return res.status(403).json({
                success: false,
                message: "Invalid Token"
            });

        }

        req.user = decoded;

        next();

    });

}

/* ================= ORDER ROUTE ================= */

app.post("/order", verifyToken, (req, res) => {

    const { item, price } = req.body;

    const username = req.user.username;

    const sql = `
        INSERT INTO orders (username, item, price)
        VALUES (?, ?, ?)
    `;

    db.query(sql, [username, item, price], (err, result) => {

        if (err) {

            return res.json({
                success: false,
                message: "Order Failed"
            });

        }

        res.json({
            success: true,
            message: "Order Placed Successfully"
        });

    });

});

/* ================= GET FOODS ================= */

app.get("/foods", (req, res) => {

    const sql = "SELECT * FROM foods";

    db.query(sql, (err, result) => {

        if (err) {
            return res.json({
                success: false,
                message: "Database Error"
            });
        }

        res.json({
            success: true,
            data: result
        });

    });

});

app.listen(5000, () => {
    console.log("Server running on http://localhost:5000/Public/index.html");
});