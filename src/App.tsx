/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Search, 
  Filter, 
  Plus, 
  User as UserIcon, 
  MapPin, 
  ShoppingBag, 
  ChevronDown, 
  LogOut,
  X,
  Leaf,
  Heart
} from 'lucide-react';

// --- Types ---
interface User {
  id: number;
  username: string;
  role: string;
  phone?: string;
  email?: string;
}

interface Product {
  id: number;
  name: string;
  price: number;
  unit: string;
  category: string;
  location: string;
  imageUrl: string;
  ownerId: number;
  ownerName?: string;
  ownerPhone?: string;
  ownerEmail?: string;
}

// --- Components ---

const Button = ({ children, onClick, variant = 'primary', className = '', type = 'button' }: any) => {
  const variants: any = {
    primary: 'bg-emerald-600 text-white hover:bg-emerald-700 shadow-sm',
    secondary: 'bg-white text-emerald-900 border border-slate-200 hover:bg-slate-50',
    ghost: 'text-slate-500 hover:bg-slate-100'
  };
  return (
    <button 
      type={type}
      onClick={onClick}
      className={`px-5 py-2.5 rounded-full font-semibold transition-all active:scale-95 flex items-center justify-center gap-2 text-sm ${variants[variant]} ${className}`}
    >
      {children}
    </button>
  );
};

const Modal = ({ isOpen, onClose, title, children }: any) => {
  if (!isOpen) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm">
      <motion.div 
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 20 }}
        className="bg-white rounded-3xl w-full max-w-md overflow-hidden shadow-2xl border border-slate-200 flex flex-col max-h-[90vh]"
      >
        <div className="p-6 border-b border-slate-100 flex justify-between items-center bg-slate-50/50 shrink-0">
          <h2 className="text-xl font-bold text-emerald-900">{title}</h2>
          <button onClick={onClose} className="p-2 hover:bg-slate-200 rounded-full text-slate-400 transition-colors">
            <X size={20} />
          </button>
        </div>
        <div className="p-8 overflow-y-auto custom-scrollbar">
          {children}
        </div>
      </motion.div>
    </div>
  );
};

export default function App() {
  const [activeTab, setActiveTab] = useState<'market' | 'profile' | 'my-products' | 'cart' | 'favorites'>('market');
  const [user, setUser] = useState<User | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [cities, setCities] = useState<string[]>([]);
  const [cart, setCart] = useState<Product[]>([]);
  const [favorites, setFavorites] = useState<number[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('Все');
  const [selectedRegion, setSelectedRegion] = useState('Все');
  
  // Modals
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isEditProfileModalOpen, setIsEditProfileModalOpen] = useState(false);
  const [isInfoModalOpen, setIsInfoModalOpen] = useState(false);
  const [infoTitle, setInfoTitle] = useState('');
  const [infoContent, setInfoContent] = useState('');
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');

  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);

  // Form States
  const [authForm, setAuthForm] = useState({ username: '', password: '', role: 'FARMER', phone: '', email: '' });
  const [profileForm, setProfileForm] = useState({ username: '', phone: '', email: '' });
  const [productForm, setProductForm] = useState({ name: '', price: '', unit: 'кг', category: 'Овощи', location: 'Алматы', imageUrl: '' });

  const categories = [
    { name: 'Все', icon: '🔍', color: 'bg-slate-100 text-slate-600' },
    { name: 'Мясо', icon: '🍖', color: 'bg-red-50 text-red-500' },
    { name: 'Зерно', icon: '🌾', color: 'bg-yellow-50 text-yellow-600' },
    { name: 'Овощи', icon: '🥦', color: 'bg-green-50 text-green-600' },
    { name: 'Фрукты', icon: '🍎', color: 'bg-orange-50 text-orange-600' },
    { name: 'Молочные продукты', icon: '🥛', color: 'bg-blue-50 text-blue-600' }
  ];

  useEffect(() => {
    fetchProducts();
    fetchCities();
  }, []);

  const fetchProducts = async () => {
    try {
      const response = await fetch('/api/products');
      const data = await response.json();
      setProducts(data);
    } catch (error) {
      console.error('Failed to fetch products', error);
    }
  };

  const fetchCities = async () => {
    try {
      const response = await fetch('/api/cities');
      const data = await response.json();
      setCities(data);
      if (data.length > 0) {
        setProductForm(prev => ({ ...prev, location: data[0] }));
      }
    } catch (error) {
      console.error('Failed to fetch cities', error);
    }
  };

  const toggleFavorite = (id: number) => {
    setFavorites(prev => prev.includes(id) ? prev.filter(fid => fid !== id) : [...prev, id]);
  };

  const addToCart = (product: Product) => {
    setCart(prev => [...prev, product]);
  };

  const removeFromCart = (index: number) => {
    setCart(prev => prev.filter((_, i) => i !== index));
  };

  const cartTotal = useMemo(() => cart.reduce((sum, p) => sum + p.price, 0), [cart]);

  const favoriteProducts = useMemo(() => {
    return products.filter(p => favorites.includes(p.id));
  }, [products, favorites]);

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    const endpoint = authMode === 'login' ? '/api/auth/login' : '/api/auth/register';
    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(authForm)
      });
      const data = await response.json();
      if (response.ok) {
        setUser(data.user);
        setIsAuthModalOpen(false);
        setAuthForm({ username: '', password: '', role: 'FARMER', phone: '', email: '' });
        setActiveTab('market');
      } else {
        setAuthError(data.message || 'Произошла ошибка');
      }
    } catch (error) {
      setAuthError('Ошибка подключения к серверу');
      console.error('Auth error', error);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setIsUploading(true);
      const reader = new FileReader();
      reader.onloadend = () => {
        setProductForm({ ...productForm, imageUrl: reader.result as string });
        setIsUploading(false);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleAddProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    try {
      const response = await fetch('/api/products', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...productForm, ownerId: user.id })
      });
      if (response.ok) {
        await fetchProducts();
        setIsAddModalOpen(false);
        setProductForm({ name: '', price: '', unit: 'кг', category: 'Овощи', location: 'Алматы', imageUrl: '' });
      }
    } catch (error) {
      console.error('Failed to add product', error);
    }
  };

  const handleEditProfile = (e: React.FormEvent) => {
    e.preventDefault();
    if (user) {
      setUser({ ...user, username: profileForm.username, phone: profileForm.phone, email: profileForm.email });
      setIsEditProfileModalOpen(false);
    }
  };

  const showInfo = (title: string, content: string) => {
    setInfoTitle(title);
    setInfoContent(content);
    setIsInfoModalOpen(true);
  };

  const filteredProducts = useMemo(() => {
    return products.filter(p => {
      const matchesSearch = p.name.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesCategory = selectedCategory === 'Все' || p.category === selectedCategory;
      const matchesRegion = selectedRegion === 'Все' || p.location === selectedRegion;
      return matchesSearch && matchesCategory && matchesRegion;
    });
  }, [products, searchQuery, selectedCategory, selectedRegion]);

  const userProducts = useMemo(() => {
    return products.filter(p => user && p.ownerId === user.id);
  }, [products, user]);

  return (
    <div className="min-h-screen bg-slate-50 flex font-sans text-slate-900">
      {/* Sidebar Navigation */}
      <aside className="w-20 bg-emerald-900 hidden md:flex flex-col items-center py-8 gap-10 text-white shadow-xl flex-shrink-0 sticky top-0 h-screen">
        <button onClick={() => setActiveTab('market')} className="bg-emerald-500 p-2 rounded-xl border border-emerald-400/30 hover:scale-110 transition-transform">
          <Leaf size={24} />
        </button>
        <nav className="flex flex-col gap-8 opacity-60">
          <button 
            onClick={() => setActiveTab('market')}
            className={`hover:opacity-100 transition-opacity p-2 rounded-lg ${activeTab === 'market' ? 'opacity-100 bg-white/10' : ''}`}
          >
            <ShoppingBag size={24} />
          </button>
          <button 
            onClick={() => setActiveTab('favorites')}
            className={`hover:opacity-100 transition-opacity p-2 rounded-lg relative ${activeTab === 'favorites' ? 'opacity-100 bg-white/10' : ''}`}
          >
            <Heart size={24} className={activeTab === 'favorites' ? 'fill-current' : ''} />
            {favorites.length > 0 && <span className="absolute top-0 right-0 w-4 h-4 bg-red-500 text-[10px] flex items-center justify-center rounded-full border-2 border-emerald-900">{favorites.length}</span>}
          </button>
          <button 
            onClick={() => setActiveTab('cart')}
            className={`hover:opacity-100 transition-opacity p-2 rounded-lg relative ${activeTab === 'cart' ? 'opacity-100 bg-white/10' : ''}`}
          >
            <Plus size={24} className="rotate-45" />
            {cart.length > 0 && <span className="absolute top-0 right-0 w-4 h-4 bg-emerald-500 text-[10px] flex items-center justify-center rounded-full border-2 border-emerald-900">{cart.length}</span>}
          </button>
          {user && (
            <button 
              onClick={() => setActiveTab('profile')}
              className={`hover:opacity-100 transition-opacity p-2 rounded-lg ${activeTab === 'profile' ? 'opacity-100 bg-white/10' : ''}`}
            >
              <UserIcon size={24} />
            </button>
          )}
          {user?.role === 'FARMER' && (
            <button 
              onClick={() => setActiveTab('my-products')}
              className={`hover:opacity-100 transition-opacity p-2 rounded-lg ${activeTab === 'my-products' ? 'opacity-100 bg-white/10' : ''}`}
            >
              <Leaf size={24} />
            </button>
          )}
        </nav>
      </aside>

      <main className="flex-1 flex flex-col min-w-0">
        <header className="h-20 bg-white border-b border-slate-200 flex items-center justify-between px-6 lg:px-10 sticky top-0 z-30">
          <div className="flex items-center gap-4">
            <h1 onClick={() => setActiveTab('market')} className="text-2xl font-black tracking-tight text-emerald-900 cursor-pointer">Agri<span className="text-emerald-500">Sauda</span></h1>
            <div className="hidden sm:block h-6 w-px bg-slate-200 mx-2"></div>
            <span className="hidden lg:block text-sm text-slate-400 font-semibold uppercase tracking-wider">B2B Аграрный Маркетплейс</span>
          </div>

          <div className="flex items-center gap-4 lg:gap-6 flex-1 max-w-2xl justify-end">
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
              <input 
                type="text" 
                placeholder="Поиск товаров..." 
                value={searchQuery}
                onFocus={() => activeTab !== 'market' && setActiveTab('market')}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-2 bg-slate-100 border-none rounded-full text-sm focus:ring-2 focus:ring-emerald-500 outline-none transition-shadow"
              />
            </div>
            {user ? (
              <div className="flex items-center gap-4">
                {user.role === 'FARMER' && (
                  <Button onClick={() => setIsAddModalOpen(true)} variant="primary" className="hidden sm:flex">
                    <Plus size={18} /> Добавить
                  </Button>
                )}
                <div className="flex items-center gap-3">
                  <div onClick={() => setActiveTab('profile')} className="text-right hidden lg:block leading-tight cursor-pointer">
                    <p className="text-xs font-bold text-emerald-600 uppercase tracking-tighter">
                      {user.role === 'FARMER' ? 'Фермер' : 'Закупщик'}
                    </p>
                    <p className="text-sm font-semibold">{user.username}</p>
                  </div>
                  <button onClick={() => { setUser(null); setActiveTab('market'); }} className="p-2.5 bg-slate-100 hover:bg-red-50 text-slate-400 hover:text-red-500 rounded-full transition-all">
                    <LogOut size={18} />
                  </button>
                </div>
              </div>
            ) : (
              <Button onClick={() => setIsAuthModalOpen(true)} variant="primary">
                Войти
              </Button>
            )}
          </div>
        </header>

        <div className="p-4 lg:p-8">
          {activeTab === 'market' && (
            <div className="space-y-8">
              {/* Bento Stats / Categories Row */}
              <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                <div className="md:col-span-2 bg-white rounded-[2rem] p-8 border border-slate-100 shadow-sm flex flex-col justify-between overflow-hidden relative group">
                  <div className="absolute -right-4 -bottom-4 opacity-5 group-hover:scale-110 transition-transform duration-700">
                    <ShoppingBag size={200} />
                  </div>
                  <div className="flex justify-between items-start relative z-10">
                    <div>
                      <h3 className="text-lg font-bold text-slate-800">Топ Категория</h3>
                      <p className="text-sm text-slate-400 mt-1">Основано на активности</p>
                    </div>
                    <span className="text-[10px] font-black uppercase tracking-[0.2em] text-emerald-600 bg-emerald-50 px-4 py-1.5 rounded-full">Сезон 2026</span>
                  </div>
                  <div className="flex gap-8 items-center mt-8 relative z-10">
                    <div className="w-24 h-24 bg-slate-50 rounded-3xl flex items-center justify-center text-4xl shadow-inner-sm">🍖</div>
                    <div>
                      <h4 className="text-3xl font-black text-slate-900">Говядина Халяль</h4>
                      <p className="text-slate-500 text-sm mt-1 max-w-xs">КРС породы Ангус, прямой поставщик из Карагандинской области.</p>
                      <div className="mt-4 flex items-baseline gap-2">
                        <span className="text-3xl font-black text-emerald-600">3200 ₸</span>
                        <span className="text-slate-300 text-sm font-bold">/ кг</span>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="bg-emerald-600 rounded-[2rem] p-8 text-white shadow-xl flex flex-col justify-between group overflow-hidden">
                  <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full blur-3xl -mr-16 -mt-16 group-hover:bg-white/20 transition-colors"></div>
                  <div>
                    <div className="text-emerald-200 text-[10px] font-black uppercase tracking-[0.2em]">Статус рынка</div>
                    <div className="text-5xl font-black mt-3">+12%</div>
                    <div className="text-sm opacity-80 mt-2 font-medium">Рост цен на зерновые</div>
                  </div>
                  <div className="h-16 w-full bg-black/10 rounded-2xl flex items-end p-3 gap-1.5 mt-8 border border-white/5">
                    {[4, 6, 3, 8, 5, 7, 9].map((h, i) => (
                      <motion.div 
                        key={i}
                        initial={{ height: 0 }}
                        animate={{ height: `${h * 10}%` }}
                        className="bg-white/90 flex-1 rounded-full border border-white/10 shadow-sm"
                      ></motion.div>
                    ))}
                  </div>
                </div>

                <div className="bg-white rounded-[2rem] p-8 border border-slate-100 shadow-sm flex flex-col">
                  <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-6">Категории</h3>
                  <div className="grid grid-cols-1 gap-3">
                    {categories.slice(1, 5).map(cat => (
                      <button 
                        key={cat.name} 
                        onClick={() => setSelectedCategory(cat.name)}
                        className={`flex items-center gap-4 p-3 rounded-2xl transition-all font-bold text-sm ${selectedCategory === cat.name ? 'ring-2 ring-emerald-500 shadow-md bg-slate-50' : 'hover:bg-slate-50'}`}
                      >
                        <div className={`w-10 h-10 rounded-xl ${cat.color} flex items-center justify-center text-lg shadow-sm`}>{cat.icon}</div>
                        {cat.name}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Filters & Product Grid */}
              <div className="space-y-6">
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                  <div className="flex flex-col gap-1">
                    <h2 className="text-3xl font-black text-emerald-900 tracking-tight">
                      {selectedCategory === 'Все' ? 'Каталог товаров' : selectedCategory}
                    </h2>
                    {searchQuery && (
                      <p className="text-sm font-bold text-slate-400">Найдено по запросу: "{searchQuery}"</p>
                    )}
                  </div>
                  <div className="flex gap-2 bg-white p-1.5 rounded-full border border-slate-200 shadow-sm flex-wrap">
                    {['Все', ...cities].slice(0, 8).map(r => (
                      <button 
                        key={r}
                        onClick={() => setSelectedRegion(r)}
                        className={`px-5 py-2 rounded-full text-xs font-black uppercase tracking-[0.1em] transition-all ${selectedRegion === r ? 'bg-emerald-900 text-white shadow-lg' : 'text-slate-400 hover:text-slate-900'}`}
                      >
                        {r}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                  <AnimatePresence mode="popLayout">
                    {filteredProducts.map((p) => (
                      <motion.div 
                        layout
                        initial={{ opacity: 0, scale: 0.95 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.9 }}
                        key={p.id} 
                        onClick={() => setSelectedProduct(p)}
                        className="group bg-white rounded-[2.5rem] overflow-hidden border border-slate-100 hover:shadow-2xl hover:-translate-y-1 transition-all duration-500 p-3 cursor-pointer"
                      >
                        <div className="aspect-[5/4] rounded-[2rem] overflow-hidden relative shadow-inner-sm">
                          <img 
                            src={p.imageUrl || 'https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&q=80&w=800'} 
                            className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700"
                            alt={p.name}
                          />
                          <div className="absolute top-4 left-4 bg-emerald-900 text-white px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-wider backdrop-blur-md bg-opacity-80">
                            {p.category}
                          </div>
                          <button 
                            onClick={(e) => { e.stopPropagation(); toggleFavorite(p.id); }}
                            className={`absolute top-4 right-4 w-10 h-10 rounded-full flex items-center justify-center backdrop-blur-md transition-all ${favorites.includes(p.id) ? 'bg-red-500 text-white' : 'bg-white/50 text-slate-900 hover:bg-white'}`}
                          >
                            <Heart size={18} className={favorites.includes(p.id) ? 'fill-current' : ''} />
                          </button>
                        </div>
                        <div className="p-6">
                          <div className="flex items-center text-slate-400 text-[10px] font-black uppercase tracking-[0.15em] mb-2">
                            <MapPin size={10} className="mr-1.5 text-emerald-500" />
                            {p.location}
                          </div>
                          <h3 className="font-bold text-xl text-slate-900 leading-tight mb-4 group-hover:text-emerald-600 transition-colors">{p.name}</h3>
                          <div className="flex justify-between items-center bg-slate-50 p-4 rounded-2xl border border-slate-100 group-hover:bg-emerald-50 transition-colors">
                            <div>
                              <p className="text-2xl font-black text-emerald-900">{p.price} <span className="text-xs font-bold text-slate-400 uppercase tracking-tighter">₸ / {p.unit}</span></p>
                            </div>
                            <button 
                              onClick={(e) => { e.stopPropagation(); addToCart(p); }}
                              className="bg-white w-10 h-10 rounded-xl flex items-center justify-center text-emerald-600 border border-slate-200 shadow-sm hover:bg-emerald-600 hover:text-white hover:scale-110 transition-all"
                            >
                              <Plus size={20} />
                            </button>
                          </div>
                        </div>
                      </motion.div>
                    ))}
                  </AnimatePresence>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'favorites' && (
            <div className="space-y-8">
              <h2 className="text-3xl font-black text-emerald-900">Избранное</h2>
              {favoriteProducts.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                  {favoriteProducts.map(p => (
                    <motion.div 
                      key={p.id}
                      layout
                      className="bg-white rounded-[2.5rem] p-3 border border-slate-100 shadow-sm"
                    >
                      <div className="aspect-square rounded-[2rem] overflow-hidden mb-4 relative">
                        <img src={p.imageUrl} className="w-full h-full object-cover" alt={p.name} />
                        <button 
                          onClick={() => toggleFavorite(p.id)}
                          className="absolute top-2 right-2 p-2 bg-white/90 text-red-500 rounded-full shadow-sm hover:bg-red-500 hover:text-white transition-colors"
                        >
                          <Heart size={16} className="fill-current" />
                        </button>
                      </div>
                      <h4 className="font-bold text-center px-2 truncate">{p.name}</h4>
                      <p className="text-center font-black text-emerald-600 mb-2">{p.price} ₸</p>
                      <Button onClick={() => addToCart(p)} className="w-full py-2 text-xs">В корзину</Button>
                    </motion.div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-20 bg-white rounded-[3rem] border border-slate-100">
                  <p className="text-slate-400 font-bold">Список избранного пуст</p>
                </div>
              )}
            </div>
          )}

          {activeTab === 'cart' && (
            <div className="space-y-8">
              <div className="flex justify-between items-center">
                <h2 className="text-3xl font-black text-emerald-900">Корзина</h2>
                {cart.length > 0 && <Button onClick={() => setCart([])} variant="secondary">Очистить</Button>}
              </div>
              
              {cart.length > 0 ? (
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                  <div className="lg:col-span-2 space-y-4">
                    {cart.map((p, i) => (
                      <div key={i} className="bg-white p-4 rounded-[2rem] border border-slate-100 flex items-center gap-6">
                        <div className="w-20 h-20 rounded-2xl overflow-hidden shrink-0">
                          <img src={p.imageUrl} className="w-full h-full object-cover" alt={p.name} />
                        </div>
                        <div className="flex-1">
                          <h4 className="font-bold text-lg">{p.name}</h4>
                          <p className="text-emerald-600 font-black">{p.price} ₸</p>
                        </div>
                        <button onClick={() => removeFromCart(i)} className="p-3 text-slate-300 hover:text-red-500 transition-colors">
                          <X size={20} />
                        </button>
                      </div>
                    ))}
                  </div>
                  <div className="bg-emerald-900 text-white p-8 rounded-[2.5rem] shadow-xl h-fit sticky top-28">
                    <h3 className="text-xl font-black mb-6">Итого</h3>
                    <div className="space-y-4 pb-6 border-b border-white/10">
                      <div className="flex justify-between opacity-60">
                        <span>Товары ({cart.length})</span>
                        <span>{cartTotal} ₸</span>
                      </div>
                      <div className="flex justify-between opacity-60">
                        <span>Сбор платформы</span>
                        <span>0 ₸</span>
                      </div>
                    </div>
                    <div className="flex justify-between text-2xl font-black py-6">
                      <span>К оплате</span>
                      <span>{cartTotal} ₸</span>
                    </div>
                    <Button onClick={() => showInfo('Оформление заказа', 'Система оформления заказа в разработке. Свяжитесь с продавцами напрямую для оплаты.')} className="w-full py-5 text-base uppercase tracking-widest bg-emerald-500 hover:bg-emerald-400">
                      Оформить сделку
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="text-center py-20 bg-white rounded-[3rem] border border-slate-100">
                  <p className="text-slate-400 font-bold">Ваша корзина пуста</p>
                </div>
              )}
            </div>
          )}

          {activeTab === 'profile' && user && (
            <div className="max-w-4xl mx-auto space-y-8">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="md:col-span-1 bg-white rounded-[2.5rem] p-10 border border-slate-100 shadow-sm flex flex-col items-center text-center">
                  <div className="w-32 h-32 bg-emerald-100 rounded-full flex items-center justify-center text-emerald-600 mb-6 border-4 border-white shadow-xl relative">
                    <UserIcon size={64} />
                    <div className="absolute bottom-0 right-0 w-8 h-8 bg-emerald-500 border-4 border-white rounded-full"></div>
                  </div>
                  <h3 className="text-2xl font-black text-slate-900">{user.username}</h3>
                  <p className="text-sm font-bold text-emerald-600 uppercase tracking-widest mt-1">
                    {user.role === 'FARMER' ? 'Фермер' : 'Закупщик'}
                  </p>
                  <div className="mt-4 text-sm text-slate-400 font-medium">
                    <p>{user.phone || 'Номер не указан'}</p>
                    <p>{user.email || 'Email не указан'}</p>
                  </div>
                  <Button 
                    variant="secondary" 
                    className="mt-8 w-full"
                    onClick={() => {
                      setProfileForm({ username: user.username, phone: user.phone || '', email: user.email || '' });
                      setIsEditProfileModalOpen(true);
                    }}
                  >
                    Редактировать
                  </Button>
                </div>

                <div className="md:col-span-2 space-y-6">
                  <div className="bg-emerald-900 rounded-[2.5rem] p-8 text-white relative overflow-hidden h-48">
                    <div className="relative z-10">
                      <h3 className="text-2xl font-black mb-2 whitespace-pre-line">Добро пожаловать,{"\n"}{user.username}!</h3>
                      <p className="text-emerald-300 font-medium">Ваш текущий баланс: 0 ₸</p>
                    </div>
                    <Leaf className="absolute -right-10 -bottom-10 text-white/10" size={200} />
                  </div>

                  <div className="grid grid-cols-2 gap-6">
                    <div className="bg-white rounded-[2rem] p-6 border border-slate-100 shadow-sm text-center">
                      <p className="text-xs font-black text-slate-400 uppercase tracking-widest mb-2">Активные лоты</p>
                      <p className="text-3xl font-black text-emerald-600">{userProducts.length}</p>
                    </div>
                    <div className="bg-white rounded-[2rem] p-6 border border-slate-100 shadow-sm text-center">
                      <p className="text-xs font-black text-slate-400 uppercase tracking-widest mb-2">Сделок завершено</p>
                      <p className="text-3xl font-black text-slate-900">0</p>
                    </div>
                  </div>
                </div>
              </div>

              {user.role === 'FARMER' && (
                <div className="bg-white rounded-[2.5rem] p-10 border border-slate-100 shadow-sm">
                  <div className="flex justify-between items-center mb-10">
                    <h3 className="text-2xl font-black text-emerald-900">Статистика продаж</h3>
                    <div className="h-2 w-32 bg-slate-100 rounded-full overflow-hidden">
                      <div className="h-full bg-emerald-500 w-1/3"></div>
                    </div>
                  </div>
                  <div className="h-40 flex items-end gap-4 pb-4">
                    {[30, 45, 25, 60, 55, 75, 40, 85, 50, 90].map((h, i) => (
                      <div key={i} className="flex-1 bg-slate-50 rounded-xl relative group">
                        <motion.div 
                          initial={{ height: 0 }}
                          animate={{ height: `${h}%` }}
                          className="absolute bottom-0 left-0 right-0 bg-emerald-500 rounded-xl transition-all group-hover:bg-emerald-600"
                        ></motion.div>
                      </div>
                    ))}
                  </div>
                  <div className="flex justify-between text-[10px] font-black text-slate-300 uppercase tracking-widest mt-6">
                    <span>Янв</span>
                    <span>Мар</span>
                    <span>Май</span>
                    <span>Июл</span>
                    <span>Сен</span>
                    <span>Ноя</span>
                  </div>
                </div>
              )}
            </div>
          )}

          {activeTab === 'my-products' && user && (
            <div className="space-y-8">
              <div className="flex justify-between items-center">
                <h2 className="text-3xl font-black text-emerald-900">Моя продукция</h2>
                <Button onClick={() => setIsAddModalOpen(true)}>
                  <Plus size={18} /> Добавить новый лот
                </Button>
              </div>
              
              {userProducts.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                  {userProducts.map(p => (
                    <motion.div 
                      key={p.id}
                      layout
                      className="bg-white rounded-[2.5rem] p-3 border border-slate-200 shadow-sm hover:shadow-lg transition-all"
                    >
                      <div className="relative aspect-square rounded-[2rem] overflow-hidden mb-4">
                        <img src={p.imageUrl} className="w-full h-full object-cover" alt={p.name} />
                        <div className="absolute bottom-3 left-3 bg-white/90 backdrop-blur-sm px-4 py-1 rounded-full text-[10px] font-black uppercase text-emerald-600">
                          {p.category}
                        </div>
                      </div>
                      <div className="p-4">
                        <h4 className="font-bold text-lg mb-4">{p.name}</h4>
                        <div className="flex justify-between items-center text-sm">
                          <p className="font-black text-emerald-600">{p.price} ₸</p>
                          <Button variant="secondary" className="px-4 py-1 text-xs">Изменить</Button>
                        </div>
                      </div>
                    </motion.div>
                  ))}
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center py-24 text-center">
                  <div className="w-24 h-24 bg-slate-100 rounded-full flex items-center justify-center text-slate-300 mb-6">
                    <Plus size={48} />
                  </div>
                  <h3 className="text-xl font-bold text-slate-400">Список пуст</h3>
                  <p className="text-slate-300 text-sm mt-2">Вы еще не добавили ни одного товара для продажи</p>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Auth / Register Bento Section (When not logged in) */}
        {!user && (
          <div className="px-4 lg:px-8 pb-20">
            <div className="bg-emerald-900 rounded-[3rem] p-12 text-center relative overflow-hidden shadow-2xl">
              <div className="absolute top-0 right-0 w-96 h-96 bg-emerald-500/20 rounded-full blur-[100px] -mr-48 -mt-48"></div>
              <div className="absolute bottom-0 left-0 w-64 h-64 bg-emerald-400/10 rounded-full blur-[80px] -ml-32 -mb-32"></div>
              
              <div className="relative z-10 max-w-2xl mx-auto space-y-8">
                <div className="w-20 h-20 bg-emerald-500/30 text-emerald-300 rounded-3xl flex items-center justify-center mx-auto border border-emerald-400/20 shadow-xl backdrop-blur-md">
                   <UserIcon size={32} />
                </div>
                <div className="space-y-4">
                  <h2 className="text-4xl md:text-5xl font-black text-white tracking-tight leading-tight">Присоединяйтесь к <span className="text-emerald-400">AgriSauda</span> прямо сейчас</h2>
                  <p className="text-emerald-100/60 text-lg md:text-xl font-medium max-w-lg mx-auto">Прямая торговля аграрной продукцией B2B. Найдите поставщиков или станьте одним из них.</p>
                </div>
                <div className="flex flex-col sm:flex-row gap-4 justify-center pt-6">
                  <button 
                    onClick={() => { setAuthMode('register'); setIsAuthModalOpen(true); }}
                    className="px-10 py-5 bg-emerald-500 text-white rounded-2xl font-black uppercase tracking-widest hover:bg-emerald-400 hover:scale-105 transition-all shadow-xl shadow-emerald-900/50"
                  >
                    Стать фермером
                  </button>
                  <button 
                    onClick={() => { setAuthMode('login'); setIsAuthModalOpen(true); }}
                    className="px-10 py-5 bg-white text-emerald-900 rounded-2xl font-black uppercase tracking-widest hover:bg-emerald-50 hover:scale-105 transition-all shadow-xl shadow-emerald-900/50"
                  >
                    Войти в кабинет
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        <footer className="bg-white mt-12 border-t border-slate-100 py-16 px-10">
          <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-center gap-12">
            <div className="space-y-4 text-center md:text-left">
              <div className="flex items-center gap-3 justify-center md:justify-start">
                <div className="w-10 h-10 bg-emerald-900 rounded-xl flex items-center justify-center text-white">
                  <Leaf size={20} />
                </div>
                <span className="text-2xl font-black text-emerald-900 tracking-tight">AgriSauda</span>
              </div>
              <p className="text-slate-400 text-sm font-semibold uppercase tracking-[0.2em]">Платформа для агробизнеса KZ</p>
            </div>
            <div className="flex flex-wrap justify-center gap-10 text-xs font-black uppercase tracking-[0.2em] text-slate-500">
              <button onClick={() => setActiveTab('market')} className="hover:text-emerald-600 transition-colors uppercase">Рынок</button>
              <button 
                onClick={() => showInfo('Помощь', 'Служба поддержки AgriSauda работает 24/7. Свяжитесь с нами по номеру +7 (707) 123-45-67 или через Telegram @AgriSaudaSupport.')} 
                className="hover:text-emerald-600 transition-colors uppercase"
              >
                Помощь
              </button>
              <button 
                onClick={() => showInfo('О нас', 'AgriSauda — это передовой цифровой мост между фермерами и закупщиками в Казахстане. Наша миссия — устранить посредников и обеспечить честные цены для обеих сторон.')} 
                className="hover:text-emerald-600 transition-colors uppercase"
              >
                О нас
              </button>
              <button 
                onClick={() => showInfo('Контакты', 'Центральный офис: г. Алматы, пр. Аль-Фараби 77. Email: info@agrisauda.kz')} 
                className="hover:text-emerald-600 transition-colors uppercase"
              >
                Контакты
              </button>
            </div>
            <div className="text-[10px] text-slate-300 font-bold uppercase tracking-widest">
              © 2026 AgriSauda B2B Systems
            </div>
          </div>
        </footer>
      </main>

      {/* Auth Modal */}
      <Modal 
        isOpen={isAuthModalOpen} 
        onClose={() => { setIsAuthModalOpen(false); setAuthError(null); }} 
        title={authMode === 'login' ? 'Вход в аккаунт' : 'Регистрация'}
      >
        <form onSubmit={handleAuth} className="space-y-6">
          <AnimatePresence>
            {authError && (
              <motion.div 
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="bg-red-50 border border-red-200 text-red-600 px-4 py-3 rounded-2xl text-sm font-bold flex items-center gap-2"
              >
                <X size={16} className="shrink-0" />
                {authError}
              </motion.div>
            )}
          </AnimatePresence>
          <div className="space-y-4">
            <div>
              <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-2 block">Логин</label>
              <input 
                type="text" 
                required
                value={authForm.username}
                onChange={e => setAuthForm({...authForm, username: e.target.value})}
                className="w-full bg-slate-50 border border-slate-100 rounded-2xl py-4 px-5 focus:ring-2 focus:ring-emerald-500 transition-all outline-none font-semibold"
                placeholder={authMode === 'login' ? "Ваш логин" : "Придумайте логин"}
              />
            </div>
            {authMode === 'register' && (
              <>
                <div>
                  <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-2 block">Номер телефона</label>
                  <input 
                    type="tel" 
                    required
                    placeholder="+7 (___) ___-__-__"
                    value={authForm.phone}
                    onChange={e => setAuthForm({...authForm, phone: e.target.value})}
                    className="w-full bg-slate-50 border border-slate-100 rounded-2xl py-4 px-5 focus:ring-2 focus:ring-emerald-500 transition-all outline-none font-semibold"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-2 block">Email</label>
                  <input 
                    type="email" 
                    required
                    placeholder="example@mail.kz"
                    value={authForm.email}
                    onChange={e => setAuthForm({...authForm, email: e.target.value})}
                    className="w-full bg-slate-50 border border-slate-100 rounded-2xl py-4 px-5 focus:ring-2 focus:ring-emerald-500 transition-all outline-none font-semibold"
                  />
                </div>
              </>
            )}
            <div>
              <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-2 block">Пароль</label>
              <input 
                type="password" 
                required
                value={authForm.password}
                onChange={e => setAuthForm({...authForm, password: e.target.value})}
                className="w-full bg-slate-50 border border-slate-100 rounded-2xl py-4 px-5 focus:ring-2 focus:ring-emerald-500 transition-all outline-none font-semibold"
                placeholder="••••••••"
              />
            </div>
            {authMode === 'register' && (
              <div>
                <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-2 block">Ваша роль</label>
                <select 
                  value={authForm.role}
                  onChange={e => setAuthForm({...authForm, role: e.target.value})}
                  className="w-full bg-slate-50 border border-slate-100 rounded-2xl py-4 px-5 focus:ring-2 focus:ring-emerald-500 transition-all outline-none font-semibold appearance-none"
                >
                  <option value="FARMER">Фермер (Продавец)</option>
                  <option value="BUYER">Трейдер / Покупатель</option>
                </select>
              </div>
            )}
          </div>
          <Button type="submit" className="w-full py-5 text-base uppercase tracking-widest">
            {authMode === 'login' ? 'Войти' : 'Создать кабинет'}
          </Button>
          <div className="pt-4 text-center">
            <button 
              type="button"
              onClick={() => setAuthMode(authMode === 'login' ? 'register' : 'login')}
              className="text-xs font-black uppercase tracking-widest text-slate-400 hover:text-emerald-600 transition-colors underline decoration-2 underline-offset-4"
            >
              {authMode === 'login' ? 'Нет аккаунта? Создать' : 'Есть аккаунт? Войти'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Add Product Modal */}
      <Modal isOpen={isAddModalOpen} onClose={() => setIsAddModalOpen(false)} title="Разместить товар">
        <form onSubmit={handleAddProduct} className="space-y-6">
          <div className="grid grid-cols-2 gap-4">
            <div className="col-span-2">
              <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1.5 block">Название продукции</label>
              <input 
                type="text" 
                required
                value={productForm.name}
                onChange={e => setProductForm({...productForm, name: e.target.value})}
                className="w-full bg-slate-50 border border-slate-100 rounded-2xl py-4 px-5 focus:ring-2 focus:ring-emerald-500 outline-none font-semibold"
                placeholder="Напр: Говядина Халяль"
              />
            </div>
            <div>
              <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1.5 block">Цена (₸)</label>
              <input 
                type="number" 
                required
                value={productForm.price}
                onChange={e => setProductForm({...productForm, price: e.target.value})}
                className="w-full bg-slate-50 border border-slate-100 rounded-2xl py-4 px-5 focus:ring-2 focus:ring-emerald-500 outline-none font-semibold"
                placeholder="0"
              />
            </div>
            <div>
              <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1.5 block">Единица измерения</label>
              <select 
                value={productForm.unit}
                onChange={e => setProductForm({...productForm, unit: e.target.value})}
                className="w-full bg-slate-50 border border-slate-100 rounded-2xl py-4 px-5 focus:ring-2 focus:ring-emerald-500 outline-none font-semibold"
              >
                <option value="кг">кг</option>
                <option value="тонна">тонна</option>
                <option value="литр">литр</option>
                <option value="шт">шт</option>
              </select>
            </div>
            <div>
              <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1.5 block">Категория</label>
              <select 
                value={productForm.category}
                onChange={e => setProductForm({...productForm, category: e.target.value})}
                className="w-full bg-slate-50 border border-slate-100 rounded-2xl py-4 px-5 focus:ring-2 focus:ring-emerald-500 outline-none font-semibold"
              >
                {categories.filter(c => c.name !== 'Все').map(c => <option key={c.name} value={c.name}>{c.name}</option>)}
              </select>
            </div>
            <div>
              <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1.5 block">Регион</label>
              <select 
                value={productForm.location}
                onChange={e => setProductForm({...productForm, location: e.target.value})}
                className="w-full bg-slate-50 border border-slate-100 rounded-2xl py-4 px-5 focus:ring-2 focus:ring-emerald-500 outline-none font-semibold appearance-none"
              >
                {cities.map(r => <option key={r} value={r}>{r}</option>)}
              </select>
            </div>
            <div className="col-span-2">
              <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1.5 block">Фото продукции</label>
              <div className="flex flex-col gap-4">
                {productForm.imageUrl ? (
                  <div className="relative w-full h-56 rounded-3xl overflow-hidden border border-slate-100 shadow-inner">
                    <img src={productForm.imageUrl} className="w-full h-full object-cover" alt="Preview" />
                    <button 
                      type="button"
                      onClick={() => setProductForm({...productForm, imageUrl: ''})}
                      className="absolute top-4 right-4 p-2 bg-black/50 text-white rounded-full hover:bg-black/70 transition-colors backdrop-blur-md"
                    >
                      <X size={20} />
                    </button>
                  </div>
                ) : (
                  <div className="relative">
                    <input 
                      type="file" 
                      accept="image/*"
                      onChange={handleFileChange}
                      className="hidden"
                      id="product-image-upload"
                    />
                    <label 
                      htmlFor="product-image-upload"
                      className="flex flex-col items-center justify-center w-full h-48 border-2 border-dashed border-slate-200 rounded-[2.5rem] hover:border-emerald-500 hover:bg-emerald-50 cursor-pointer transition-all group"
                    >
                      <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center mb-3 group-hover:scale-110 transition-transform">
                        <Plus className="text-slate-300 group-hover:text-emerald-500" size={32} />
                      </div>
                      <span className="text-sm font-bold text-slate-400 group-hover:text-emerald-600">
                        {isUploading ? 'Загрузка...' : 'Загрузить фото с устройства'}
                      </span>
                    </label>
                  </div>
                )}
              </div>
            </div>
          </div>
          <Button type="submit" className="w-full py-5 text-base uppercase tracking-widest mt-2" disabled={isUploading}>
            {isUploading ? 'Пожалуйста, подождите...' : 'Выставить на торговую площадку'}
          </Button>
        </form>
      </Modal>

      {/* Edit Profile Modal */}
      <Modal isOpen={isEditProfileModalOpen} onClose={() => setIsEditProfileModalOpen(false)} title="Редактировать профиль">
        <form onSubmit={handleEditProfile} className="space-y-6">
          <div className="space-y-4">
            <div>
              <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-2 block">Новое имя пользователя</label>
              <input 
                type="text" 
                required
                value={profileForm.username}
                onChange={e => setProfileForm({ ...profileForm, username: e.target.value })}
                className="w-full bg-slate-50 border border-slate-100 rounded-2xl py-4 px-5 focus:ring-2 focus:ring-emerald-500 transition-all outline-none font-semibold"
              />
            </div>
            <div>
              <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-2 block">Номер телефона</label>
              <input 
                type="tel" 
                required
                value={profileForm.phone}
                onChange={e => setProfileForm({ ...profileForm, phone: e.target.value })}
                className="w-full bg-slate-50 border border-slate-100 rounded-2xl py-4 px-5 focus:ring-2 focus:ring-emerald-500 transition-all outline-none font-semibold"
              />
            </div>
            <div>
              <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-2 block">Email</label>
              <input 
                type="email" 
                required
                value={profileForm.email}
                onChange={e => setProfileForm({ ...profileForm, email: e.target.value })}
                className="w-full bg-slate-50 border border-slate-100 rounded-2xl py-4 px-5 focus:ring-2 focus:ring-emerald-500 transition-all outline-none font-semibold"
              />
            </div>
          </div>
          <Button type="submit" className="w-full py-5 text-base uppercase tracking-widest font-black">
            Сохранить изменения
          </Button>
        </form>
      </Modal>

      {/* Info Modal (Help, About, etc) */}
      <Modal isOpen={isInfoModalOpen} onClose={() => setIsInfoModalOpen(false)} title={infoTitle}>
        <div className="space-y-6">
          <p className="text-slate-600 leading-relaxed font-medium">
            {infoContent}
          </p>
          <Button onClick={() => setIsInfoModalOpen(false)} className="w-full py-4 uppercase tracking-widest">
            Закрыть
          </Button>
        </div>
      </Modal>

      {/* Product Detail Modal */}
      <Modal 
        isOpen={!!selectedProduct} 
        onClose={() => setSelectedProduct(null)} 
        title="Детали предложения"
      >
        {selectedProduct && (
          <div className="space-y-8">
            <div className="aspect-video w-full rounded-[2.5rem] overflow-hidden shadow-xl">
              <img 
                src={selectedProduct.imageUrl || 'https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&q=80&w=800'} 
                className="w-full h-full object-cover"
                alt={selectedProduct.name}
              />
            </div>
            <div className="space-y-6">
              <div className="flex justify-between items-start">
                <div>
                  <div className="flex items-center gap-2 mb-2">
                    <span className="text-[10px] font-black uppercase tracking-[0.2em] text-emerald-600 bg-emerald-50 px-3 py-1 rounded-full">
                      {selectedProduct.category}
                    </span>
                    <span className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 border border-slate-100 px-3 py-1 rounded-full flex items-center gap-1">
                      <MapPin size={10} /> {selectedProduct.location}
                    </span>
                  </div>
                  <h3 className="text-3xl font-black text-slate-900 tracking-tight">{selectedProduct.name}</h3>
                </div>
                <div className="text-right">
                  <p className="text-3xl font-black text-emerald-600">{selectedProduct.price} ₸</p>
                  <p className="text-sm font-bold text-slate-400 uppercase">за {selectedProduct.unit}</p>
                </div>
              </div>
              
              <div className="bg-slate-50 p-6 rounded-[2rem] border border-slate-100">
                <div className="flex items-center gap-4 mb-4">
                  <div className="w-12 h-12 bg-white rounded-2xl flex items-center justify-center text-emerald-600 border border-slate-200">
                    <UserIcon size={24} />
                  </div>
                  <div>
                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest leading-none mb-1">Продавец</p>
                    <p className="font-bold text-slate-900">{selectedProduct.ownerName || `Фермерское хозяйство #${selectedProduct.ownerId}`}</p>
                  </div>
                </div>
                <div className="space-y-2 mb-4">
                  <div className="flex items-center gap-2 text-sm text-slate-600">
                    <span className="w-5 h-5 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center">📞</span>
                    <span className="font-semibold">{selectedProduct.ownerPhone}</span>
                  </div>
                  <div className="flex items-center gap-2 text-sm text-slate-600">
                    <span className="w-5 h-5 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center">✉️</span>
                    <span className="font-semibold">{selectedProduct.ownerEmail}</span>
                  </div>
                </div>
                <p className="text-slate-500 text-sm leading-relaxed">
                  Продукция прошла проверку качества и соответствует всем нормам агропромышленного комплекса. Возможна доставка или самовывоз. Для заключения B2B сделки свяжитесь с продавцом.
                </p>
              </div>

              <div className="flex gap-4">
                <Button 
                  onClick={() => addToCart(selectedProduct)}
                  className="flex-1 py-5 text-base uppercase tracking-widest bg-emerald-900 hover:bg-black"
                >
                  Добавить в корзину
                </Button>
                <Button 
                  variant="secondary" 
                  className={`p-5 ${favorites.includes(selectedProduct.id) ? 'text-red-500 bg-red-50 border-red-200' : ''}`}
                  onClick={() => toggleFavorite(selectedProduct.id)}
                >
                  <Heart size={24} className={favorites.includes(selectedProduct.id) ? 'fill-current' : ''} />
                </Button>
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
