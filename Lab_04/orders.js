const express = require('express');
const jwt = require('jsonwebtoken');
const JWT_SECRET = 'klucz-zabezpieczen-2603-admin';
const { Sequelize, DataTypes } = require('sequelize');
const app = express();
const PORT = 3002;
const BOOKS_SERVICE_URL = 'http://localhost:3001';

app.use(express.json());

function authenticateToken(req, res, next) {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) {
        return res.status(401).json({ error: 'Brak tokena, wymagane logowanie' });
    }
    jwt.verify(token, JWT_SECRET, (e, userPayload) => {
        if (e) {
            return res.status(403).json({ error: 'Nieprawidłowy lub wygasły token' });
        }
        req.user = userPayload;
        next();
    });
}

const sequelize = new Sequelize({
    dialect: 'sqlite',
    storage: './orders.sqlite',
    logging: false,
});

const Orders = sequelize.define('Orders', {
    userId: {
        type: DataTypes.INTEGER,
        allowNull: false,
    },
    bookId: {
        type: DataTypes.INTEGER,
        allowNull: false,
    },
    quantity: {
        type: DataTypes.INTEGER,
        allowNull: false,
    },
});

app.get('/api/orders/:userId', async (req, res) => {
    try {
        const orders = await Orders.findAll({
            where: { userId: req.params.userId }
        });
        res.json(orders);
    } catch (e) {
        res.status(500).json({ error: e.message });
    }
});

app.post('/api/orders', authenticateToken, async (req, res) => {
    try {
        const tokenUserId = req.user.userId;
        const { bookId, quantity } = req.body;

        if (req.body.userId !== undefined && Number(req.body.userId) !== tokenUserId) {
            return res.status(403).json({ error: 'Nie możesz składać zamówień za innego użytkownika' });
        }

        if (!bookId || !quantity) {
            return res.status(400).json({ error: 'Niepełne dane ' });
        }

        let bookResponse;
        try {
            bookResponse = await fetch(`${BOOKS_SERVICE_URL}/api/books/${bookId}`);
        } catch (err) {
            return res.status(503).json({ error: 'Nie można połączyć się z serwisem książek' });
        }

        if (bookResponse.status === 404) {
            return res.status(400).json({ error: `Książka o id ${bookId} nie istnieje` });
        }

        if (!bookResponse.ok) {
            return res.status(502).json({ error: 'Błąd podczas sprawdzania książki w serwisie książek' });
        }

        const newOrder = await Orders.create({
            userId: tokenUserId,
            bookId,
            quantity,
        });
        res.status(201).json({ id: newOrder.id });
    } catch (e) {
        res.status(400).json({ error: e.message });
    }
});

app.delete('/api/orders/:orderId', authenticateToken, async (req, res) => {
    try {
        const order = await Orders.findByPk(req.params.orderId);
        if (!order) {
            return res.status(404).json({ error: 'Nie można usunąć nieistniejącego zamówienia!' });
        }

        if (order.userId !== req.user.userId) {
            return res.status(403).json({ error: 'Nie możesz usuwać zamówień innego użytkownika' });
        }

        await order.destroy();
        res.json({ message: 'Zamówienie usunięte' });
    } catch (e) {
        res.status(500).json({ error: e.message });
    }
});

app.patch('/api/orders/:orderId', authenticateToken, async (req, res) => {
    try {
        const order = await Orders.findByPk(req.params.orderId);
        if (!order) {
            return res.status(404).json({ error: 'Zamówienie nie znalezione' });
        }

        if (order.userId !== req.user.userId) {
            return res.status(403).json({ error: 'Nie możesz edytować zamówień innego użytkownika' });
        }

        const { userId, bookId, quantity } = req.body;
        if (userId !== undefined && Number(userId) !== req.user.userId) {
            return res.status(403).json({ error: 'Nie możesz zmienić właściciela zamówienia' });
        }

        if (bookId !== undefined) {
            let bookResponse;
            try {
                bookResponse = await fetch(`${BOOKS_SERVICE_URL}/api/books/${bookId}`);
            } catch (err) {
                return res.status(503).json({ error: 'Nie można połączyć się z serwisem książek' });
            }
            if (bookResponse.status === 404) {
                return res.status(400).json({ error: `Książka o id ${bookId} nie istnieje` });
            }
            if (!bookResponse.ok) {
                return res.status(502).json({ error: 'Błąd podczas sprawdzania książki w serwisie książek' });
            }
            order.bookId = bookId;
        }

        if (quantity !== undefined) order.quantity = quantity;

        await order.save();
        res.json(order);
    } catch (e) {
        res.status(400).json({ error: e.message });
    }
});

sequelize.sync().then(() => {
    app.listen(PORT, () => {
        console.log(`Orders service działa na http://localhost:${PORT}`);
    });
});