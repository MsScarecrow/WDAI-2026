const express = require('express');
const { Sequelize, DataTypes } = require('sequelize');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');

const app = express();
const PORT = 3003;
const JWT_SECRET = 'klucz-zabezpieczen-2603-admin';
app.use(express.json());

const sequelize = new Sequelize({
    dialect: 'sqlite',
    storage: './users.sqlite',
    logging: false,
});

const User = sequelize.define('User', {
    email:{
        type: DataTypes.STRING,
        allowNull: false,
        unique: true,
    },
    password:{
        type: DataTypes.STRING,
        allowNull: false,
    },
});


app.post('/api/register', async(req, res)=>{
    try{
        const{email, password} = req.body;
        if(!email || !password){
            return res.status(400).json({ error: 'Podaj email i hasło' });
        }

        const alreadyRegistered = await User.findOne({where:{email}});
        if(alreadyRegistered){
            return res.status(409).json({ error: 'Konto o tym mailu już istnieje' });
        }

        const hashedPassword = await bcrypt.hash(password, 10);
        const newUser = await User.create({
            email,
            password: hashedPassword,
        });
        res.status(201).json({id: newUser.id});
    } catch(e){
        res.status(400).json({error: e.message});
    }
});

app.post('/api/login', async(req, res) => {
    try{
        const{email, password} = req.body;
        const user = await User.findOne({where:{email}});
        if(!user){
            return res.status(401).json({error: 'Nieprawidłowy email lub hasło'});
        }
        const isPasswordValid = await bcrypt.compare(password, user.password);
        if (!isPasswordValid){
            return res.status(401).json({error: "Nieprawidłowy email lub hasło"});
        }

        const token = jwt.sign(
            {userId: user.id, email: user.email },
            JWT_SECRET,
            {expiresIn: '2h'}
        );
        res.json({token});
    } catch(e){
        res.status(500).json({error: e.message});
    }


})


sequelize.sync().then(() => {
  app.listen(PORT, () => {
    console.log(`Users service działa na http://localhost:${PORT}`);
  });
});