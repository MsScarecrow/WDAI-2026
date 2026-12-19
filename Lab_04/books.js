const express = require('express');
const { Sequelize, DataTypes } = require('sequelize');
const jwt = require('jsonwebtoken');
const JWT_SECRET = 'klucz-zabezpieczen-2603-admin';
const app = express();
const PORT = 3001;

app.use(express.json());

function authenticateToken(req,res,next){
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if(!token){
        return res.status(401).json({error: 'Brak tokena, wymagane logowanie'});
    }
    jwt.verify(token, JWT_SECRET, (e, userPayload)=>{
        if(e){
            return res.status(403).json({error: 'Nieprawidłowy lub wygasły token'});
        }
        req.user = userPayload;
        next();
    });
}

const sequelize = new Sequelize({
    dialect: 'sqlite',
    storage: './books.sqlite',
    logging: false,
});

const Book = sequelize.define('Book',{
    title: {
        type: DataTypes.STRING,
        allowNull: false,
    },
    author: {
        type: DataTypes.STRING,
        allowNull: false,
    },
    year: {
        type: DataTypes.INTEGER,
        allowNull: false,
    },
});

app.get('/api/books', async(req, res) => {
    try{
        const books = await Book.findAll();
        res.json(books);
    } catch (e){
        res.status(500).json({error: e.message});
    }
});

app.get('/api/books/:bookId', async(req, res) => {
    try{
        const book = await Book.findByPk(req.params.bookId);
        if (!book){
            return res.status(404).json({error: 'Nie ma takiej książki'});
        }

        res.json(book);

    } catch (e){
        res.status(500).json({error: e.message});
    }
});

app.post('/api/books', authenticateToken, async(req, res) => {
    try{
        const {title, author, year} = req.body;
        const newBook = await Book.create({title, author, year});
        res.status(201).json({id: newBook.id});
    } catch (e){
        res.status(400).json({error: e.message});
    }
});

app.delete('/api/books/:bookId', authenticateToken, async(req, res) => {
    try{
        const deletedCount = await Book.destroy({
            where: {id: req.params.bookId},
        });
        
        if(deletedCount===0){
            return res.status(404).json({ error: 'Nie można usunąć nieistniejącej książki!' });
        }
        res.json({message: 'Książka usunięta'});
    } catch (e){
        res.status(500).json({error: e.message});
    }
});

sequelize.sync().then(() => {
    app.listen(PORT, () => {
        console.log(`Books service działa na http://localhost:${PORT}`);
    });
});

