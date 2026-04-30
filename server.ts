import express from 'express';
import { createServer as createViteServer } from 'vite';
import path from 'path';
import cors from 'cors';
import bcrypt from 'bcryptjs';

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(cors());
  app.use(express.json({ limit: '10mb' }));
  app.use(express.urlencoded({ limit: '10mb', extended: true }));

  // In-memory "database" to simulate PostgreSQL for this session
  const users: any[] = [];
  const products: any[] = [
    { id: 1, name: 'Говядина премиум', price: 1200, unit: 'кг', category: 'Мясо', location: 'Алматы', imageUrl: 'https://images.unsplash.com/photo-1588168333986-5078d3ae3976?auto=format&fit=crop&q=80&w=800', ownerId: 0 },
    { id: 2, name: 'Пшеница твердых сортов', price: 95, unit: 'кг', category: 'Зерно', location: 'Костанай', imageUrl: 'https://images.unsplash.com/photo-1574323347407-f5e1ad6d020b?auto=format&fit=crop&q=80&w=800', ownerId: 0 }
  ];
  const cities = [
    'Алматы', 'Астана', 'Шымкент', 'Караганда', 'Актобе', 
    'Тараз', 'Павлодар', 'Усть-Каменогорск', 'Семей', 'Кызылорда',
    'Костанай', 'Атырау', 'Талдыкорган', 'Петропавловск', 'Актау'
  ];

  // Auth Routes
  app.post('/api/auth/register', async (req, res) => {
    const { username, password, role, phone, email } = req.body;
    console.log('Registering user:', username);

    if (users.find(u => u.username === username)) {
      return res.status(400).json({ message: 'Пользователь с таким именем уже существует' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const newUser = { 
      id: users.length + 1, 
      username, 
      password: hashedPassword, 
      role: role || 'FARMER',
      phone: phone || '',
      email: email || ''
    };
    users.push(newUser);

    res.status(201).json({ message: 'Регистрация успешна', user: { id: newUser.id, username: newUser.username, role: newUser.role, phone: newUser.phone, email: newUser.email } });
  });

  app.post('/api/auth/login', async (req, res) => {
    const { username, password } = req.body;
    const user = users.find(u => u.username === username);

    if (!user || !(await bcrypt.compare(password, user.password))) {
      return res.status(401).json({ message: 'Неверные логин или пароль' });
    }

    res.json({ message: 'Вход выполнен', user: { id: user.id, username: user.username, role: user.role, phone: user.phone, email: user.email } });
  });

  // Product Routes
  app.get('/api/products', (req, res) => {
    // Enrich products with owner info for contact
    const enrichedProducts = products.map(p => {
      const owner = users.find(u => u.id === p.ownerId);
      return {
        ...p,
        ownerName: owner ? owner.username : 'Система',
        ownerPhone: owner ? owner.phone : '+7 (700) 000-00-00',
        ownerEmail: owner ? owner.email : 'support@agrisauda.kz'
      };
    });
    res.json(enrichedProducts);
  });

  app.post('/api/products', (req, res) => {
    const { name, price, unit, category, location, imageUrl, ownerId } = req.body;
    
    if (!ownerId) {
      return res.status(400).json({ message: 'Owner ID is required' });
    }

    const newProduct = {
      id: products.length + 1,
      name,
      price,
      unit,
      category,
      location,
      imageUrl,
      ownerId
    };
    products.push(newProduct);
    res.status(201).json(newProduct);
  });

  app.get('/api/cities', (req, res) => {
    res.json(cities);
  });

  // Vite Integration
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`AgriSauda Server running on http://localhost:${PORT}`);
  });
}

startServer();
