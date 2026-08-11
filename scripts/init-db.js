require('dotenv').config();
const mysql = require('mysql2/promise');

async function initDatabase() {
    let connection;

    try {
        // Connect to MySQL without selecting a database first
        connection = await mysql.createConnection({
            host: process.env.DB_HOST,
            port: Number(process.env.DB_PORT || 3306),
            user: process.env.DB_USER,
            password: process.env.DB_PASSWORD
        });

        console.log('Connected to MySQL.');

        const dbName = process.env.DB_NAME;

        await connection.query(`
            CREATE DATABASE IF NOT EXISTS \`${dbName}\`
            CHARACTER SET utf8mb4
            COLLATE utf8mb4_unicode_ci
        `);

        console.log(`Database "${dbName}" is ready.`);

        await connection.query(`USE \`${dbName}\``);

        // ====================================================
        // USERS
        // ====================================================

        await connection.query(`
            CREATE TABLE IF NOT EXISTS users (
                id INT AUTO_INCREMENT PRIMARY KEY,
                name VARCHAR(100) NOT NULL,
                father_name VARCHAR(100) NOT NULL,
                id_number VARCHAR(100) NOT NULL UNIQUE,
                ref_code VARCHAR(100) NOT NULL,
                password_hash VARCHAR(255) NOT NULL,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        `);

        // ====================================================
        // SHOPS
        // ====================================================

        await connection.query(`
            CREATE TABLE IF NOT EXISTS shops (
                id INT AUTO_INCREMENT PRIMARY KEY,
                shop_name VARCHAR(150) NOT NULL,
                rent_per_month DECIMAL(15,2) NOT NULL DEFAULT 0,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        `);

        // ====================================================
        // SHOPKEEPERS
        // ====================================================

        await connection.query(`
            CREATE TABLE IF NOT EXISTS shopkeepers (
                id INT AUTO_INCREMENT PRIMARY KEY,

                shop_id INT NOT NULL,

                name VARCHAR(100) NOT NULL,
                id_number VARCHAR(100) NOT NULL,
                father_name VARCHAR(100) NOT NULL,
                mobile VARCHAR(50) NOT NULL,

                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

                CONSTRAINT fk_shopkeeper_shop
                    FOREIGN KEY (shop_id)
                    REFERENCES shops(id)
                    ON DELETE CASCADE
                    ON UPDATE CASCADE
            )
        `);

        // ====================================================
        // SHOP RENT / MONTHLY PAYMENTS
        // ====================================================

        await connection.query(`
            CREATE TABLE IF NOT EXISTS shop_rent (
                id INT AUTO_INCREMENT PRIMARY KEY,

                shop_id INT NOT NULL,

                month VARCHAR(20) NOT NULL,
                year INT NOT NULL,

                rent_amount DECIMAL(15,2) NOT NULL DEFAULT 0,
                paid_amount DECIMAL(15,2) NOT NULL DEFAULT 0,

                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

                CONSTRAINT fk_rent_shop
                    FOREIGN KEY (shop_id)
                    REFERENCES shops(id)
                    ON DELETE CASCADE
                    ON UPDATE CASCADE,

                UNIQUE KEY unique_shop_month_year (
                    shop_id,
                    month,
                    year
                )
            )
        `);

        // ====================================================
        // SALES
        // ====================================================

        await connection.query(`
            CREATE TABLE IF NOT EXISTS sales (
                id INT AUTO_INCREMENT PRIMARY KEY,

                shop_id INT NOT NULL,

                item_name VARCHAR(150) NOT NULL,

                quantity DECIMAL(15,2) NOT NULL DEFAULT 0,

                unit_sell_price DECIMAL(15,2) NOT NULL DEFAULT 0,

                total_sell_price DECIMAL(15,2) NOT NULL DEFAULT 0,

                paid_by_customer DECIMAL(15,2) NOT NULL DEFAULT 0,

                remained_on_customer DECIMAL(15,2)
                    GENERATED ALWAYS AS (
                        total_sell_price - paid_by_customer
                    ) STORED,

                customer_name VARCHAR(150) NOT NULL,

                customer_phone VARCHAR(50),

                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

                CONSTRAINT fk_sale_shop
                    FOREIGN KEY (shop_id)
                    REFERENCES shops(id)
                    ON DELETE CASCADE
                    ON UPDATE CASCADE
            )
        `);

        // ====================================================
        // INDEXES
        // ====================================================

        await connection.query(`
            CREATE INDEX idx_shop_name
            ON shops(shop_name)
        `).catch(() => {});

        await connection.query(`
            CREATE INDEX idx_shopkeeper_name
            ON shopkeepers(name)
        `).catch(() => {});

        await connection.query(`
            CREATE INDEX idx_shopkeeper_id_number
            ON shopkeepers(id_number)
        `).catch(() => {});

        await connection.query(`
            CREATE INDEX idx_shopkeeper_mobile
            ON shopkeepers(mobile)
        `).catch(() => {});

        await connection.query(`
            CREATE INDEX idx_rent_shop
            ON shop_rent(shop_id)
        `).catch(() => {});

        await connection.query(`
            CREATE INDEX idx_sales_shop
            ON sales(shop_id)
        `).catch(() => {});

        console.log('');
        console.log('========================================');
        console.log('RQStore database initialized successfully');
        console.log('========================================');
        console.log('');
        console.log('Tables created:');
        console.log('- users');
        console.log('- shops');
        console.log('- shopkeepers');
        console.log('- shop_rent');
        console.log('- sales');
        console.log('');

    } catch (error) {
        console.error('Database initialization failed:');
        console.error(error.message);

    } finally {
        if (connection) {
            await connection.end();
        }
    }
}

initDatabase();