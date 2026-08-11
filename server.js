// ============================================================
// SHOP RENT MANAGEMENT SYSTEM
// Server.js
// ============================================================

require('dotenv').config();

const express = require('express');
const session = require('express-session');
const bcrypt = require('bcryptjs');
const path = require('path');

const pool = require('./db');

const app = express();

const PORT = process.env.PORT || 3000;

const SIGNUP_REF_CODE =
    process.env.SIGNUP_REF_CODE || 'xRQ2693';


// ============================================================
// MIDDLEWARE
// ============================================================

app.use(express.json());

app.use(express.urlencoded({
    extended: true
}));


app.use(
    session({
        secret:
            process.env.SESSION_SECRET ||
            'dev_secret_change_me',

        resave: false,

        saveUninitialized: false,

        cookie: {
            httpOnly: true,

            maxAge:
                1000 *
                60 *
                60 *
                8
        }
    })
);


app.use(
    express.static(
        path.join(__dirname, 'public')
    )
);


// ============================================================
// AUTH MIDDLEWARE
// ============================================================

function requireAuth(req, res, next) {

    if (
        !req.session ||
        !req.session.user
    ) {

        return res.status(401).json({
            error:
                'Not logged in. Please login first.'
        });

    }

    next();
}


// ============================================================
// CURRENT USER
// ============================================================

function currentUser(req) {

    return {

        entered_by_name:
            req.session.user.name,

        entered_by_id:
            req.session.user.id_number

    };

}


// ============================================================
// SIGNUP
// ============================================================

app.post('/api/signup', async (req, res) => {

    try {

        const {
            name,
            father_name,
            id_number,
            ref_code,
            password
        } = req.body;


        if (
            !name ||
            !father_name ||
            !id_number ||
            !ref_code ||
            !password
        ) {

            return res.status(400).json({
                error:
                    'All fields are required.'
            });

        }


        if (ref_code !== SIGNUP_REF_CODE) {

            return res.status(403).json({
                error:
                    'Invalid reference code.'
            });

        }


        if (password.length < 4) {

            return res.status(400).json({
                error:
                    'Password must be at least 4 characters.'
            });

        }


        const [existing] =
            await pool.query(
                `
                SELECT id
                FROM users
                WHERE id_number=?
                   OR name=?
                `,
                [
                    id_number,
                    name
                ]
            );


        if (existing.length > 0) {

            return res.status(409).json({
                error:
                    'User already exists.'
            });

        }


        const password_hash =
            await bcrypt.hash(
                password,
                10
            );


        await pool.query(
            `
            INSERT INTO users
            (
                name,
                father_name,
                id_number,
                ref_code,
                password_hash
            )
            VALUES (?,?,?,?,?)
            `,
            [
                name,
                father_name,
                id_number,
                ref_code,
                password_hash
            ]
        );


        res.json({
            success: true,
            message:
                'Signup successful.'
        });


    }
    catch (err) {

        console.error(err);

        res.status(500).json({
            error:
                'Server error during signup.'
        });

    }

});


// ============================================================
// LOGIN
// ============================================================

app.post('/api/login', async (req, res) => {

    try {

        const {
            name,
            password
        } = req.body;


        if (!name || !password) {

            return res.status(400).json({
                error:
                    'Name and password are required.'
            });

        }


        const [rows] =
            await pool.query(
                `
                SELECT *
                FROM users
                WHERE name=?
                `,
                [name]
            );


        if (rows.length === 0) {

            return res.status(401).json({
                error:
                    'Invalid name or password.'
            });

        }


        const user = rows[0];


        const match =
            await bcrypt.compare(
                password,
                user.password_hash
            );


        if (!match) {

            return res.status(401).json({
                error:
                    'Invalid name or password.'
            });

        }


        req.session.user = {

            id:
                user.id,

            name:
                user.name,

            id_number:
                user.id_number

        };


        res.json({

            success: true,

            user: {

                name:
                    user.name,

                id_number:
                    user.id_number

            }

        });


    }
    catch (err) {

        console.error(err);

        res.status(500).json({
            error:
                'Server error during login.'
        });

    }

});


// ============================================================
// LOGOUT
// ============================================================

app.post('/api/logout', (req, res) => {

    req.session.destroy(err => {

        if (err) {

            return res.status(500).json({
                error:
                    'Logout failed.'
            });

        }


        res.json({
            success: true
        });

    });

});


// ============================================================
// SESSION
// ============================================================

app.get('/api/session', (req, res) => {

    if (
        req.session &&
        req.session.user
    ) {

        return res.json({

            loggedIn: true,

            user:
                req.session.user

        });

    }


    res.json({
        loggedIn: false
    });

});


// ============================================================
// CREATE SHOP
// ============================================================

app.post('/api/shops', requireAuth, async (req, res) => {

    try {

        const {
            shop_name,
            rent_per_month,
            shopkeeper_name,
            shopkeeper_id,
            father_name,
            mobile
        } = req.body;


        if (
            !shop_name ||
            !rent_per_month ||
            !shopkeeper_name ||
            !shopkeeper_id ||
            !father_name ||
            !mobile
        ) {

            return res.status(400).json({
                error:
                    'All shop and shopkeeper fields are required.'
            });

        }


        const rent =
            Number(rent_per_month);


        if (
            !Number.isFinite(rent) ||
            rent <= 0
        ) {

            return res.status(400).json({
                error:
                    'Monthly rent must be greater than zero.'
            });

        }


        const [result] =
            await pool.query(
                `
                INSERT INTO shops
                (
                    shop_name,
                    rent_per_month,
                    shopkeeper_name,
                    shopkeeper_id,
                    father_name,
                    mobile
                )
                VALUES (?,?,?,?,?,?)
                `,
                [
                    shop_name.trim(),
                    rent,
                    shopkeeper_name.trim(),
                    shopkeeper_id.trim(),
                    father_name.trim(),
                    mobile.trim()
                ]
            );


        res.json({

            success: true,

            shop_id:
                result.insertId,

            message:
                'Shop created successfully.'

        });


    }
    catch (err) {

        console.error(err);


        if (
            err.code === 'ER_DUP_ENTRY'
        ) {

            return res.status(409).json({
                error:
                    'This shop already exists.'
            });

        }


        res.status(500).json({
            error:
                'Server error while creating shop.'
        });

    }

});


// ============================================================
// GET ALL SHOPS
// ============================================================

app.get('/api/shops', requireAuth, async (req, res) => {

    try {

        const [rows] =
            await pool.query(
                `
                SELECT
                    id,
                    shop_name,
                    rent_per_month,
                    shopkeeper_name,
                    shopkeeper_id,
                    father_name,
                    mobile,
                    created_at
                FROM shops
                ORDER BY shop_name ASC
                `
            );


        res.json({
            shops: rows
        });


    }
    catch (err) {

        console.error(err);

        res.status(500).json({
            error:
                'Server error while loading shops.'
        });

    }

});


// ============================================================
// GET ONE SHOP + ALL RENT HISTORY
// ============================================================

app.get(
    '/api/shops/:id',
    requireAuth,
    async (req, res) => {

        try {

            const shopId =
                Number(req.params.id);


            if (!shopId) {

                return res.status(400).json({
                    error:
                        'Invalid shop ID.'
                });

            }


            const [shops] =
                await pool.query(
                    `
                    SELECT *
                    FROM shops
                    WHERE id=?
                    `,
                    [shopId]
                );


            if (shops.length === 0) {

                return res.status(404).json({
                    error:
                        'Shop not found.'
                });

            }


            const [rentPayments] =
                await pool.query(
                    `
                    SELECT
                        id,
                        shop_id,
                        month,
                        year,
                        rent_amount,
                        paid_amount,
                        remainder,
                        entered_by_name,
                        entered_by_id,
                        created_at,
                        updated_at
                    FROM rent_payments
                    WHERE shop_id=?
                    ORDER BY year DESC, id DESC
                    `,
                    [shopId]
                );


            const [[totals]] =
                await pool.query(
                    `
                    SELECT

                        COALESCE(
                            SUM(rent_amount),
                            0
                        ) AS total_rent,

                        COALESCE(
                            SUM(paid_amount),
                            0
                        ) AS total_paid,

                        COALESCE(
                            SUM(remainder),
                            0
                        ) AS total_remainder

                    FROM rent_payments

                    WHERE shop_id=?
                    `,
                    [shopId]
                );


            res.json({

                shop:
                    shops[0],

                rent_payments:
                    rentPayments,

                totals

            });


        }
        catch (err) {

            console.error(err);

            res.status(500).json({
                error:
                    'Server error while loading shop.'
            });

        }

    }
);


// ============================================================
// ADD / UPDATE MONTHLY RENT
// ============================================================

app.post(
    '/api/shops/:id/rent',
    requireAuth,
    async (req, res) => {

        try {

            const shopId =
                Number(req.params.id);


            const {
                month,
                year,
                paid_amount
            } = req.body;


            if (
                !shopId ||
                !month ||
                !year
            ) {

                return res.status(400).json({
                    error:
                        'Shop, month and year are required.'
                });

            }


            const paid =
                Number(paid_amount || 0);


            if (
                !Number.isFinite(paid) ||
                paid < 0
            ) {

                return res.status(400).json({
                    error:
                        'Paid amount cannot be negative.'
                });

            }


            const [shops] =
                await pool.query(
                    `
                    SELECT
                        rent_per_month
                    FROM shops
                    WHERE id=?
                    `,
                    [shopId]
                );


            if (shops.length === 0) {

                return res.status(404).json({
                    error:
                        'Shop not found.'
                });

            }


            const rent =
                Number(
                    shops[0].rent_per_month
                );


            const {
                entered_by_name,
                entered_by_id
            } =
                currentUser(req);


            await pool.query(
                `
                INSERT INTO rent_payments
                (
                    shop_id,
                    month,
                    year,
                    rent_amount,
                    paid_amount,
                    entered_by_name,
                    entered_by_id
                )
                VALUES (?,?,?,?,?,?,?)

                ON DUPLICATE KEY UPDATE

                    paid_amount=VALUES(paid_amount),

                    entered_by_name=
                        VALUES(entered_by_name),

                    entered_by_id=
                        VALUES(entered_by_id)
                `,
                [
                    shopId,
                    month,
                    Number(year),
                    rent,
                    paid,
                    entered_by_name,
                    entered_by_id
                ]
            );


            res.json({

                success: true,

                message:
                    'Rent payment saved successfully.'

            });


        }
        catch (err) {

            console.error(err);

            res.status(500).json({
                error:
                    'Server error while saving rent.'
            });

        }

    }
);


// ============================================================
// SEARCH SHOPS
// ============================================================

app.get(
    '/api/search',
    requireAuth,
    async (req, res) => {

        try {

            const q =
                `%${String(
                    req.query.q || ''
                ).trim()}%`;


            const [rows] =
                await pool.query(
                    `
                    SELECT

                        s.id AS shop_id,

                        s.shop_name,

                        s.rent_per_month,

                        s.shopkeeper_name,

                        s.shopkeeper_id,

                        s.father_name,

                        s.mobile,

                        r.month,

                        r.year,

                        r.rent_amount,

                        r.paid_amount,

                        r.remainder

                    FROM shops s

                    LEFT JOIN rent_payments r
                        ON r.shop_id=s.id

                    WHERE

                        s.shop_name LIKE ?

                        OR

                        s.shopkeeper_name LIKE ?

                        OR

                        s.shopkeeper_id LIKE ?

                        OR

                        s.mobile LIKE ?

                    ORDER BY

                        s.shop_name ASC,

                        r.year DESC,

                        r.id DESC

                    LIMIT 1000
                    `,
                    [
                        q,
                        q,
                        q,
                        q
                    ]
                );


            res.json({
                rows
            });


        }
        catch (err) {

            console.error(err);

            res.status(500).json({
                error:
                    'Search failed.'
            });

        }

    }
);


// ============================================================
// SHOP SUMMARY
// ============================================================

app.get(
    '/api/shops/:id/summary',
    requireAuth,
    async (req, res) => {

        try {

            const shopId =
                Number(req.params.id);


            const [[summary]] =
                await pool.query(
                    `
                    SELECT

                        COALESCE(
                            SUM(rent_amount),
                            0
                        ) AS total_rent,

                        COALESCE(
                            SUM(paid_amount),
                            0
                        ) AS total_paid,

                        COALESCE(
                            SUM(remainder),
                            0
                        ) AS total_remainder

                    FROM rent_payments

                    WHERE shop_id=?
                    `,
                    [shopId]
                );


            res.json({
                summary
            });


        }
        catch (err) {

            console.error(err);

            res.status(500).json({
                error:
                    'Unable to calculate shop summary.'
            });

        }

    }
);


// ============================================================
// DATABASE TEST
// ============================================================

async function testDatabase() {

    try {

        const connection =
            await pool.getConnection();

        console.log(
            '✓ Database connected successfully.'
        );

        connection.release();

    }
    catch (err) {

        console.error(
            '✗ Database connection failed.'
        );

        console.error(err);

        process.exit(1);

    }

}


// ============================================================
// START SERVER
// ============================================================

async function startServer() {

    await testDatabase();

    app.listen(
        PORT,
        () => {

            console.log(
                `
========================================

Shop Rent Management System

Running:
http://localhost:${PORT}

Environment:
${process.env.NODE_ENV || 'development'}

Status:
Server is ready

========================================
`
            );

        }
    );

}


startServer();


// ============================================================
// SHUTDOWN
// ============================================================

process.on(
    'SIGINT',
    async () => {

        console.log(
            '\nClosing server...'
        );

        await pool.end();

        process.exit(0);

    }
);


process.on(
    'SIGTERM',
    async () => {

        console.log(
            '\nServer terminated.'
        );

        await pool.end();

        process.exit(0);

    }
);