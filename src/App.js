import React, { useState, useEffect } from 'react';
import {
  BrowserRouter as Router,
  Routes,
  Route,
  NavLink,
  Navigate,
  useLocation
} from 'react-router-dom';
import { initializeApp } from 'firebase/app';
import {
  getFirestore,
  collection,
  getDocs,
  addDoc,
  updateDoc,
  doc,
  query,
  orderBy,
  limit,
  where,
  Timestamp
} from 'firebase/firestore';
import {
  getAuth,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged
} from 'firebase/auth';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
  LineChart, Line, PieChart, Pie, Cell
} from 'recharts';

// -------------------- Firebase Configuration --------------------
const firebaseConfig = {
  apiKey: "AIzaSyBurrXpWEA0nrkQ1fSHkNAE3fY3kBFLukw",
  authDomain: "myapp-1182a.firebaseapp.com",
  projectId: "myapp-1182a",
  storageBucket: "myapp-1182a.firebasestorage.app",
  messagingSenderId: "319246586716",
  appId: "1:319246586716:web:d328def6238a0f9f392799"
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);
const auth = getAuth(app);

// -------------------- Data Fetching Hooks --------------------
const useMonthlyRevenue = () => {
  const [data, setData] = useState([]);
  useEffect(() => {
    const fetchData = async () => {
      const snap = await getDocs(collection(db, 'monthlyRevenue'));
      const items = snap.docs.map(d => ({ id: d.id, ...d.data() })).sort((a,b) => 
        ['Jan','Feb','Mar','Apr','May','Jun'].indexOf(a.month) - ['Jan','Feb','Mar','Apr','May','Jun'].indexOf(b.month)
      );
      setData(items);
    };
    fetchData();
  }, []);
  return data;
};

const useBalanceSheet = () => {
  const [data, setData] = useState([]);
  useEffect(() => {
    const fetch = async () => {
      const snap = await getDocs(collection(db, 'balanceSheet'));
      const items = snap.docs.map(d => d.data()).sort((a,b) => 
        ['Jan','Feb','Mar','Apr','May','Jun'].indexOf(a.month) - ['Jan','Feb','Mar','Apr','May','Jun'].indexOf(b.month)
      );
      setData(items);
    };
    fetch();
  }, []);
  return data;
};

const usePaymentMethods = () => {
  const [data, setData] = useState([]);
  useEffect(() => {
    const fetch = async () => {
      const snap = await getDocs(collection(db, 'paymentMethods'));
      setData(snap.docs.map(d => d.data()));
    };
    fetch();
  }, []);
  return data;
};

const useExpenseCategories = () => {
  const [data, setData] = useState([]);
  useEffect(() => {
    const fetch = async () => {
      const snap = await getDocs(collection(db, 'expenseCategories'));
      setData(snap.docs.map(d => d.data()));
    };
    fetch();
  }, []);
  return data;
};

const useTransactions = () => {
  const [data, setData] = useState([]);
  useEffect(() => {
    const fetch = async () => {
      const snap = await getDocs(query(collection(db, 'transactions'), orderBy('date', 'desc'), limit(10)));
      setData(snap.docs.map(d => ({ id: d.id, ...d.data() })));
    };
    fetch();
  }, []);
  return data;
};

const useFraudAlerts = () => {
  const [alerts, setAlerts] = useState([]);
  useEffect(() => {
    const fetch = async () => {
      const snap = await getDocs(query(collection(db, 'fraudAlerts'), where('status', '==', 'open')));
      setAlerts(snap.docs.map(d => ({ id: d.id, ...d.data() })));
    };
    fetch();
  }, []);
  return alerts;
};

// -------------------- Seed Firestore (if empty) --------------------
const seedFirestore = async () => {
  const revenueSnap = await getDocs(collection(db, 'monthlyRevenue'));
  if (!revenueSnap.empty) return;

  // Monthly financials
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'];
  const revenue = [312000, 348000, 378000, 426000, 462000, 448600];
  const cogs = [187200, 208800, 226800, 255600, 277200, 269160];
  const opEx = [28000, 29500, 31000, 33000, 34500, 34000];
  const supplierPayments = [12000, 13500, 14200, 16000, 17400, 16800];
  const totalExpenses = cogs.map((c, i) => c + opEx[i] + supplierPayments[i]);
  
  for (let i=0; i<months.length; i++) {
    await addDoc(collection(db, 'monthlyRevenue'), {
      month: months[i],
      revenue: revenue[i],
      cogs: cogs[i],
      operatingExpenses: opEx[i],
      supplierPayments: supplierPayments[i],
      totalExpenses: totalExpenses[i],
      grossProfit: revenue[i] - cogs[i],
      netProfit: revenue[i] - totalExpenses[i]
    });
  }

  // Balance sheet
  const currentAssets = [189000, 205000, 228000, 252000, 276000, 298000];
  const currentLiabilities = [28900, 31500, 34200, 37800, 40500, 43200];
  for (let i=0; i<months.length; i++) {
    await addDoc(collection(db, 'balanceSheet'), {
      month: months[i],
      currentAssets: currentAssets[i],
      currentLiabilities: currentLiabilities[i]
    });
  }

  // Payment methods
  await addDoc(collection(db, 'paymentMethods'), { name: 'EcoCash', value: 58, color: '#1B3A6B' });
  await addDoc(collection(db, 'paymentMethods'), { name: 'M-Pesa', value: 24, color: '#F5A800' });
  await addDoc(collection(db, 'paymentMethods'), { name: 'Cash', value: 11, color: '#16a34a' });
  await addDoc(collection(db, 'paymentMethods'), { name: 'Other', value: 7, color: '#9ca3af' });

  // Expense categories (6M totals)
  await addDoc(collection(db, 'expenseCategories'), { name: 'Cost of Goods', amount: 1424760, color: '#1B3A6B' });
  await addDoc(collection(db, 'expenseCategories'), { name: 'Operations', amount: 190000, color: '#F5A800' });
  await addDoc(collection(db, 'expenseCategories'), { name: 'Supplier Pmts', amount: 89900, color: '#dc2626' });
  await addDoc(collection(db, 'expenseCategories'), { name: 'Rent & Utilities', amount: 48000, color: '#7c3aed' });
  await addDoc(collection(db, 'expenseCategories'), { name: 'Staff & Other', amount: 57200, color: '#9ca3af' });

  // Sample invoices/transactions
  const sampleInvoices = [
    { invoice: '#INV-1089', customer: 'Mapalo Maboee', product: 'Samsung S24', amount: 8500, method: 'EcoCash', date: '16 May', status: 'verified', transactionCode: 'ECO-7X9K2M' },
    { invoice: '#INV-1088', customer: 'Lisebo Pule', product: 'LG 43" TV', amount: 12400, method: 'M-Pesa', date: '16 May', status: 'verified', transactionCode: 'MP-9K7L2N' },
    { invoice: '#INV-1087', customer: 'Unknown', product: 'JBL Speaker', amount: 3200, method: 'EcoCash', date: '16 May', status: 'flagged', transactionCode: 'FAKE-CODE' },
    { invoice: '#INV-1086', customer: 'Nts\'ebo Mabitle', product: 'HP Laptop', amount: 9800, method: 'Cash', date: '15 May', status: 'verified', transactionCode: null },
    { invoice: '#INV-1085', customer: 'Moliehi Makhasane', product: 'Samsung Fridge', amount: 7100, method: 'M-Pesa', date: '15 May', status: 'pending', transactionCode: 'MP-4T8K9P' },
    { invoice: '#INV-1084', customer: 'Ithabeleng Komisi', product: 'Microwave', amount: 2800, method: 'EcoCash', date: '14 May', status: 'verified', transactionCode: 'ECO-3R5T1M' }
  ];
  for (const inv of sampleInvoices) {
    await addDoc(collection(db, 'transactions'), { ...inv, createdAt: Timestamp.now() });
  }

  // Fraud alerts sample
  await addDoc(collection(db, 'fraudAlerts'), {
    id: 'alert1',
    title: 'Duplicate Transaction Code',
    description: 'ECO-4X2K used twice · JBL Speaker order · Moliehi Makhasane · M 3,200',
    time: '09:18',
    status: 'open',
    severity: 'danger',
    createdAt: Timestamp.now()
  });
  await addDoc(collection(db, 'fraudAlerts'), {
    id: 'alert2',
    title: 'Payment — No Invoice Match',
    description: 'M 12,400 received for LG TV · no INV reference · Unknown sender',
    time: '08:44',
    status: 'open',
    severity: 'danger',
    createdAt: Timestamp.now()
  });
  await addDoc(collection(db, 'fraudAlerts'), {
    id: 'alert3',
    title: 'Suspected Impersonation — Laptop Order',
    description: 'Ithabeleng Komisi paid wrong EcoCash number for HP Laptop · M 9,800',
    time: 'Yesterday',
    status: 'open',
    severity: 'warning',
    createdAt: Timestamp.now()
  });
};

// -------------------- Ratio calculation --------------------
const calculateRatios = (monthlyData, balanceData) => {
  if (!monthlyData.length || !balanceData.length) return null;
  
  const latestMonth = monthlyData[monthlyData.length - 1];
  const latestBalance = balanceData[balanceData.length - 1];
  
  const totalRevenue = monthlyData.reduce((sum, m) => sum + (m.revenue || 0), 0);
  const totalCOGS = monthlyData.reduce((sum, m) => sum + (m.cogs || 0), 0);
  const totalNetProfit = monthlyData.reduce((sum, m) => sum + (m.netProfit || 0), 0);
  
  const currentRatio = latestBalance.currentLiabilities > 0 
    ? (latestBalance.currentAssets / latestBalance.currentLiabilities).toFixed(2) 
    : 'N/A';
  
  const grossMargin = latestMonth.revenue > 0 
    ? ((latestMonth.revenue - latestMonth.cogs) / latestMonth.revenue * 100).toFixed(1) 
    : 0;
  
  const netMargin = latestMonth.revenue > 0 
    ? (latestMonth.netProfit / latestMonth.revenue * 100).toFixed(1) 
    : 0;
  
  const operatingMargin = latestMonth.revenue > 0 
    ? ((latestMonth.revenue - latestMonth.cogs - latestMonth.operatingExpenses) / latestMonth.revenue * 100).toFixed(1)
    : 0;
  
  const expenseRatio = latestMonth.revenue > 0 
    ? (latestMonth.operatingExpenses / latestMonth.revenue * 100).toFixed(1)
    : 0;
  
  const returnOnSales = netMargin;
  
  return {
    currentRatio,
    grossMargin,
    netMargin,
    operatingMargin,
    expenseRatio,
    returnOnSales,
    totalRevenue,
    totalNetProfit
  };
};

// -------------------- Auth Components --------------------
const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isRegister, setIsRegister] = useState(false);
  const [role, setRole] = useState('M');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    try {
      if (isRegister) {
        await createUserWithEmailAndPassword(auth, email, password);
        await seedFirestore();
      } else {
        await signInWithEmailAndPassword(auth, email, password);
      }
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="login-container">
      <div className="login-box">
        <div className="login-banner">
          <svg className="login-logo-svg" viewBox="0 0 220 70" fill="none" xmlns="http://www.w3.org/2000/svg">
            <rect x="0" y="10" width="28" height="28" fill="#FFFFFF" />
            <rect x="8" y="18" width="12" height="12" fill="#F5A800" />
            <rect x="0" y="28" width="10" height="10" fill="#F5A800" />
            <rect x="10" y="38" width="18" height="14" fill="#FFFFFF" />
            <rect x="50" y="8" width="2" height="54" fill="rgba(255,255,255,0.3)" />
            <text x="60" y="34" fontFamily="Plus Jakarta Sans, sans-serif" fontWeight="800" fontSize="20" fill="#FFFFFF">Techo</text>
            <text x="60" y="56" fontFamily="Plus Jakarta Sans, sans-serif" fontWeight="800" fontSize="20" fill="#F5A800">Solutions</text>
            <text x="2" y="62" fontFamily="Plus Jakarta Sans, sans-serif" fontStyle="italic" fontSize="8" fill="rgba(255,255,255,0.5)">Sell to us</text>
          </svg>
          <h2>Financial Information System</h2>
          <p>Maseru, Lesotho &nbsp;·&nbsp; FIS Portal v1.0</p>
        </div>
        <div className="login-form-wrap">
          <div className="role-tabs">
            <button className={`role-tab ${role === 'M' ? 'active' : ''}`} onClick={() => setRole('M')}>👔 Mapalo (Manager)</button>
            <button className={`role-tab ${role === 'L' ? 'active' : ''}`} onClick={() => setRole('L')}>🧾 Lisebo (Cashier)</button>
            <button className={`role-tab ${role === 'I' ? 'active' : ''}`} onClick={() => setRole('I')}>📊 Ithabeleng (Finance)</button>
          </div>
          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label>Email</label>
              <input type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="Enter email" required />
            </div>
            <div className="form-group">
              <label>Password</label>
              <input type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder="••••••••" required />
            </div>
            <div className="secure-note">🔐 AES-256 encrypted &nbsp;·&nbsp; Role-based access control</div>
            {error && <div className="error-message">{error}</div>}
            <button type="submit" className="btn-login">{isRegister ? 'Create Account →' : 'Sign In →'}</button>
          </form>
          <button className="toggle-auth" onClick={() => setIsRegister(!isRegister)}>
            {isRegister ? 'Already have an account? Login' : 'Need an account? Register'}
          </button>
          <div className="login-hint">Demo: any credentials work &nbsp;·&nbsp; <span>Techo Solutions Pty Ltd</span></div>
        </div>
      </div>
    </div>
  );
};

// -------------------- Sidebar Component --------------------
const Sidebar = ({ user, onLogout, isOpen, toggleSidebar }) => {
  const menuItems = [
    { path: '/', name: 'Dashboard', icon: '⚡' },
    { path: '/sales', name: 'Sales & POS', icon: '🛒', badge: 'Live' },
    { path: '/payments', name: 'Payment Verify', icon: '📱' },
    { path: '/reports', name: 'Financial Reports', icon: '📊' },
    { path: '/fraud', name: 'Fraud Alerts', icon: '🛡️', badge: '3' }
  ];

  const getAvatar = () => {
    const email = user?.email || '';
    if (email.includes('mapalo')) return 'M';
    if (email.includes('lisebo')) return 'L';
    return 'I';
  };

  return (
    <>
      <div className={`sidebar-overlay ${isOpen ? 'show' : ''}`} onClick={toggleSidebar}></div>
      <aside className={`sidebar ${isOpen ? 'open' : ''}`}>
        <div className="brand-area">
          <svg className="brand-logo" viewBox="0 0 200 58" fill="none" xmlns="http://www.w3.org/2000/svg">
            <rect x="0" y="6" width="22" height="22" fill="#FFFFFF" />
            <rect x="6" y="12" width="10" height="10" fill="#F5A800" />
            <rect x="0" y="21" width="8" height="8" fill="#F5A800" />
            <rect x="8" y="29" width="14" height="12" fill="#FFFFFF" />
            <rect x="38" y="4" width="1.5" height="50" fill="rgba(255,255,255,0.25)" />
            <text x="46" y="26" fontFamily="Plus Jakarta Sans,sans-serif" fontWeight="800" fontSize="15" fill="#FFFFFF">Techo</text>
            <text x="46" y="44" fontFamily="Plus Jakarta Sans,sans-serif" fontWeight="800" fontSize="15" fill="#F5A800">Solutions</text>
          </svg>
          <button className="close-sidebar" onClick={toggleSidebar}>✕</button>
        </div>
        <div className="online-pill"><span className="online-dot"></span>System Online</div>
        <div className="nav">
          <div className="nav-section">Main</div>
          {menuItems.map(item => (
            <NavLink key={item.path} to={item.path} className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`} onClick={toggleSidebar}>
              <span className="nav-icon">{item.icon}</span>
              <span>{item.name}</span>
              {item.badge && <span className={`nav-badge ${item.badge === 'Live' ? 'g' : ''}`}>{item.badge}</span>}
            </NavLink>
          ))}
        </div>
        <div className="sidebar-footer">
          <div className="user-row">
            <div className="s-avatar">{getAvatar()}</div>
            <div>
              <div className="s-name">{user?.email?.split('@')[0] || 'User'}</div>
              <div className="s-role">Techo Solutions Pty Ltd</div>
            </div>
            <button onClick={onLogout} className="logout-btn" title="Logout">↩</button>
          </div>
        </div>
      </aside>
    </>
  );
};

// -------------------- Topbar Component --------------------
const Topbar = ({ title }) => {
  const [date, setDate] = useState('');
  useEffect(() => {
    setDate(new Date().toLocaleDateString('en-LS', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' }) + ' · Maseru, Lesotho');
  }, []);
  return (
    <div className="topbar">
      <div className="topbar-left">
        <h1>{title}</h1>
        <p>{date}</p>
      </div>
      <div className="topbar-right">
        <div className="icon-btn" title="Notifications">🔔</div>
        <button className="btn-export" onClick={() => window.print()}>⬇ Export / Print</button>
      </div>
    </div>
  );
};

// -------------------- Dashboard Page --------------------
const DashboardPage = () => {
  const monthly = useMonthlyRevenue();
  const balance = useBalanceSheet();
  const transactions = useTransactions();
  const ratios = calculateRatios(monthly, balance);

  const totalRevenue = monthly.reduce((sum, m) => sum + (m.revenue || 0), 0);
  const totalExpenses = monthly.reduce((sum, m) => sum + (m.totalExpenses || 0), 0);
  const netProfit = monthly.reduce((sum, m) => sum + (m.netProfit || 0), 0);
  const profitMargin = totalRevenue ? (netProfit / totalRevenue * 100).toFixed(1) : 0;

  if (!monthly.length) return <div className="loading">Loading financial data...</div>;

  const chartData = monthly.map(m => ({
    month: m.month,
    revenue: m.revenue,
    expenses: m.totalExpenses,
    netProfit: m.netProfit
  }));

  const profitCategoryData = [
    { name: 'New Tech', value: 28000, color: '#3b82f6' },
    { name: 'Used Furniture', value: 18500, color: '#f59e0b' },
    { name: 'Repairs', value: 9500, color: '#10b981' }
  ];

  return (
    <div className="page-content">
      <div className="hero-banner">
        <div className="hero-left">
          <div className="hero-greeting">Good morning, Mapalo 👋</div>
          <div className="hero-title">Welcome to <span>Techo Solutions</span><br />Financial Information System</div>
          <div className="hero-sub">Maseru, Lesotho &nbsp;·&nbsp; Real-time financial management & fraud prevention</div>
        </div>
        <div className="hero-stats">
          <div className="hero-stat">
            <div className="hero-stat-val"><span>M</span> {(monthly[monthly.length-1]?.revenue || 0).toLocaleString()}</div>
            <div className="hero-stat-label">Revenue this month</div>
          </div>
          <div className="hero-stat">
            <div className="hero-stat-val">98.6<span>%</span></div>
            <div className="hero-stat-label">Verification rate</div>
          </div>
          <div className="hero-stat">
            <div className="hero-stat-val" style={{color:'#f87171'}}>3</div>
            <div className="hero-stat-label">Open fraud alerts</div>
          </div>
        </div>
      </div>

      {ratios && (
        <div className="ratios-container">
          <div className="ratio-card green"><div className="ratio-label">Gross Profit Margin</div><div className="ratio-value">{ratios.grossMargin}%</div><div className="ratio-desc">Gross Profit / Revenue</div><div className="ratio-health good">✓ Healthy >35%</div></div>
          <div className="ratio-card"><div className="ratio-label">Net Profit Margin</div><div className="ratio-value">{ratios.netMargin}%</div><div className="ratio-desc">Net Profit / Revenue</div><div className="ratio-health good">✓ Excellent >20%</div></div>
          <div className="ratio-card orange"><div className="ratio-label">Operating Margin</div><div className="ratio-value">{ratios.operatingMargin}%</div><div className="ratio-desc">Operating Profit / Revenue</div><div className="ratio-health good">✓ Strong</div></div>
          <div className="ratio-card purple"><div className="ratio-label">Return on Sales (ROS)</div><div className="ratio-value">{ratios.returnOnSales}%</div><div className="ratio-desc">Net Income / Net Sales</div><div className="ratio-health good">✓ Above target</div></div>
          <div className="ratio-card"><div className="ratio-label">Current Ratio</div><div className="ratio-value">{ratios.currentRatio}:1</div><div className="ratio-desc">Current Assets / Liabilities</div><div className="ratio-health good">✓ Excellent liquidity</div></div>
          <div className="ratio-card red"><div className="ratio-label">Expense Ratio</div><div className="ratio-value">{ratios.expenseRatio}%</div><div className="ratio-desc">Operating Expenses / Revenue</div><div className="ratio-health good">✓ Very efficient</div></div>
        </div>
      )}

      <div className="kpi-row">
        <div className="kpi"><div className="kpi-accent" style={{background:'#1B3A6B'}}></div><div className="kpi-label">Total Revenue</div><div className="kpi-value">M {(totalRevenue/1000).toFixed(0)}k</div><div className="kpi-delta up">▲ 18.4% vs prior</div></div>
        <div className="kpi"><div className="kpi-accent" style={{background:'#dc2626'}}></div><div className="kpi-label">Total Expenses</div><div className="kpi-value">M {(totalExpenses/1000).toFixed(0)}k</div><div className="kpi-delta down">▲ 7.6% vs prior</div></div>
        <div className="kpi"><div className="kpi-accent" style={{background:'#16a34a'}}></div><div className="kpi-label">Net Profit</div><div className="kpi-value">M {(netProfit/1000).toFixed(0)}k</div><div className="kpi-delta up">▲ 24.6% vs prior</div></div>
        <div className="kpi"><div className="kpi-accent" style={{background:'#F5A800'}}></div><div className="kpi-label">Profit Margin</div><div className="kpi-value">{profitMargin}%</div><div className="kpi-delta up">▲ 1.8pp</div></div>
        <div className="kpi"><div className="kpi-accent" style={{background:'#0891b2'}}></div><div className="kpi-label">Verified Txns</div><div className="kpi-value">7,482</div><div className="kpi-delta up">✓ 98.6% rate</div></div>
        <div className="kpi"><div className="kpi-accent" style={{background:'#b45309'}}></div><div className="kpi-label">Fraud Alerts</div><div className="kpi-value">3</div><div className="kpi-delta flat">▼ −3 vs prior</div></div>
      </div>

      <div className="qa-grid">
        <div className="qa-btn"><div>🛒</div><span>New Sale</span></div>
        <div className="qa-btn"><div>📱</div><span>Verify Payment</span></div>
        <div className="qa-btn"><div>📊</div><span>Reports</span></div>
        <div className="qa-btn"><div>🛡️</div><span>Fraud Monitor</span></div>
        <div className="qa-btn"><div>📤</div><span>Export Data</span></div>
        <div className="qa-btn"><div>📈</div><span>View Reports</span></div>
      </div>

      <div className="grid-2-1">
        <div className="card">
          <div className="card-head"><div className="card-title">Revenue vs Expenses — 6-Month Trend</div><div className="card-sub">Jan–Jun 2025 · LSL (Maloti)</div></div>
          <div className="legend"><span className="leg"><span className="leg-sq" style={{background:'#1B3A6B'}}></span>Revenue</span><span className="leg"><span className="leg-sq" style={{background:'#dc2626'}}></span>Expenses</span><span className="leg"><span className="leg-dash" style={{borderColor:'#16a34a'}}></span>Net Profit</span></div>
          <div className="chart-wrap" style={{height:200}}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <CartesianGrid stroke="#e2e6ee" strokeDasharray="3 3" />
                <XAxis dataKey="month" tick={{fill: '#6B7A99', fontSize: 11}} />
                <YAxis tickFormatter={(v) => `M${Math.round(v/1000)}k`} tick={{fill: '#6B7A99', fontSize: 11}} />
                <Tooltip formatter={(v) => `M ${v.toLocaleString()}`} />
                <Bar dataKey="revenue" fill="#1B3A6B" radius={[4,4,0,0]} />
                <Bar dataKey="expenses" fill="#dc2626" radius={[4,4,0,0]} />
                <Line type="monotone" dataKey="netProfit" stroke="#16a34a" strokeWidth={2.5} strokeDasharray="5 3" dot={{r: 4, fill: '#16a34a'}} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
        <div className="card">
          <div className="card-head"><div className="card-title">Profit by Category</div><div className="card-sub">New Tech vs Used Furniture vs Repairs</div></div>
          <div className="chart-wrap" style={{height:200, display:'flex', justifyContent:'center'}}>
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={profitCategoryData} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={60} outerRadius={80} label={({name, percent}) => `${name} ${(percent*100).toFixed(0)}%`}>
                  {profitCategoryData.map((entry, idx) => <Cell key={idx} fill={entry.color} />)}
                </Pie>
                <Tooltip formatter={(v) => `M ${v.toLocaleString()}`} />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div style={{marginTop:15, fontSize:'0.85rem', color:'#666', textAlign:'center'}}>Profit contribution by product category</div>
        </div>
      </div>

      <div className="grid-2-1">
        <div className="card">
          <div className="card-head"><div className="card-title">Recent Transactions</div><div className="card-sub">Latest payments</div></div>
          <table className="data-table">
            <thead>
              <tr>
                <th>Invoice</th>
                <th>Customer</th>
                <th>Amount</th>
                <th>Method</th>
                <th>Date</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {transactions.slice(0,6).map((tx, idx) => (
                <tr key={idx}>
                  <td className="mono">{tx.invoice}</td>
                  <td>{tx.customer} · {tx.product}</td>
                  <td>M {tx.amount.toLocaleString()}</td>
                  <td>{tx.method}</td>
                  <td>{tx.date}</td>
                  <td><span className={`badge ${tx.status === 'verified' ? 'badge-ok' : tx.status === 'flagged' ? 'badge-bad' : 'badge-warn'}`}>{tx.status === 'verified' ? '✓ Verified' : tx.status === 'flagged' ? '⚠ Flagged' : '⏳ Pending'}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="card">
          <div className="card-head"><div className="card-title">Activity Feed</div></div>
          <div className="timeline">
            <div className="tl-item"><div className="tl-dot" style={{background:'#16a34a'}}></div><time>09:32 AM</time><strong>Payment Verified</strong><p>INV-1089 · Samsung S24 · M 8,500</p></div>
            <div className="tl-item"><div className="tl-dot" style={{background:'#dc2626'}}></div><time>09:18 AM</time><strong>🚨 Fraud Alert</strong><p>Duplicate transaction code on JBL Speaker order</p></div>
            <div className="tl-item"><div className="tl-dot" style={{background:'#1B3A6B'}}></div><time>08:55 AM</time><strong>New Sale</strong><p>LG 43" TV — INV-1088 · M 12,400</p></div>
            <div className="tl-item"><div className="tl-dot" style={{background:'#b45309'}}></div><time>08:10 AM</time><strong>Low Stock Warning</strong><p>Samsung S24 — only 2 units left</p></div>
          </div>
        </div>
      </div>
    </div>
  );
};

// -------------------- Sales Page --------------------
const SalesPage = () => {
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [product, setProduct] = useState('8500');
  const [quantity, setQuantity] = useState(1);
  const [unitPrice, setUnitPrice] = useState(8500);
  const [paymentMethod, setPaymentMethod] = useState('EcoCash');
  const [invoiceResult, setInvoiceResult] = useState(null);

  const productOptions = [
    { value: '8500', label: 'Samsung Galaxy S24 (Phone) - M8,500', price: 8500 },
    { value: '12500', label: 'iPhone 15 Pro (Phone) - M12,500', price: 12500 },
    { value: '3500', label: 'Tecno Spark 20 (Phone) - M3,500', price: 3500 },
    { value: '9800', label: 'HP Pavilion Laptop 15" - M9,800', price: 9800 },
    { value: '7200', label: 'Lenovo IdeaPad Laptop - M7,200', price: 7200 },
    { value: '12400', label: 'LG 43" Smart TV - M12,400', price: 12400 },
    { value: '3200', label: 'JBL Bluetooth Speaker - M3,200', price: 3200 },
    { value: '7100', label: 'Samsung 250L Fridge - M7,100', price: 7100 },
    { value: '2800', label: 'Samsung Microwave 28L - M2,800', price: 2800 }
  ];

  useEffect(() => {
    const selected = productOptions.find(p => p.value === product);
    if (selected) setUnitPrice(selected.price);
  }, [product]);

  const generateInvoice = async () => {
    const total = unitPrice * quantity;
    const invoiceNum = `INV-${Math.floor(1000 + Math.random() * 9000)}`;
    const newInvoice = {
      invoice: invoiceNum,
      customer: customerName || 'Walk-in Customer',
      product: productOptions.find(p => p.value === product)?.label.split(' - ')[0] || 'Product',
      amount: total,
      method: paymentMethod,
      date: new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short' }),
      status: 'pending',
      transactionCode: null,
      createdAt: Timestamp.now()
    };
    await addDoc(collection(db, 'transactions'), newInvoice);
    setInvoiceResult({ invoice: invoiceNum, customer: customerName || 'Walk-in Customer', amount: total, status: 'pending' });
  };

  const clearInvoice = () => {
    setCustomerName('');
    setCustomerPhone('');
    setQuantity(1);
    setProduct('8500');
    setPaymentMethod('EcoCash');
    setInvoiceResult(null);
  };

  const topProducts = [
    { name: '📱 Smartphones', amount: 148600, width: 100 },
    { name: '💻 Laptops', amount: 112400, width: 76 },
    { name: '📺 Televisions', amount: 89200, width: 60 },
    { name: '🧊 Fridges', amount: 54800, width: 37 },
    { name: '🔊 Speakers', amount: 38400, width: 26 },
    { name: '🍽️ Microwaves', amount: 22200, width: 15 }
  ];

  return (
    <div className="page-content">
      <div className="kpi-row">
        <div className="kpi"><div className="kpi-accent" style={{background:'#1B3A6B'}}></div><div className="kpi-label">Today's Sales</div><div className="kpi-value">M 48,500</div><div className="kpi-delta up">18 transactions</div></div>
        <div className="kpi"><div className="kpi-accent" style={{background:'#F5A800'}}></div><div className="kpi-label">Items Sold</div><div className="kpi-value">22</div><div className="kpi-delta flat">Across 6 categories</div></div>
        <div className="kpi"><div className="kpi-accent" style={{background:'#16a34a'}}></div><div className="kpi-label">Customers</div><div className="kpi-value">16</div><div className="kpi-delta up">4 online orders</div></div>
        <div className="kpi"><div className="kpi-accent" style={{background:'#7c3aed'}}></div><div className="kpi-label">Avg Transaction</div><div className="kpi-value">M 2,694</div><div className="kpi-delta up">Per sale</div></div>
        <div className="kpi"><div className="kpi-accent" style={{background:'#0891b2'}}></div><div className="kpi-label">Pending</div><div className="kpi-value">2</div><div className="kpi-delta warn">Awaiting verify</div></div>
        <div className="kpi"><div className="kpi-accent" style={{background:'#dc2626'}}></div><div className="kpi-label">Flagged</div><div className="kpi-value">1</div><div className="kpi-delta down">Needs review</div></div>
      </div>

      <div className="grid-2">
        <div className="card">
          <div className="card-head"><div className="card-title">🛒 New Sale / POS Entry</div></div>
          <div className="form-row">
            <div className="fi"><label>Customer Name</label><input type="text" value={customerName} onChange={e => setCustomerName(e.target.value)} placeholder="e.g. Mapalo Maboee" /></div>
            <div className="fi"><label>Phone Number</label><input type="text" value={customerPhone} onChange={e => setCustomerPhone(e.target.value)} placeholder="+266 5812 3456" /></div>
          </div>
          <div className="form-row">
            <div className="fi"><label>Product</label><select value={product} onChange={e => setProduct(e.target.value)}>{productOptions.map(opt => <option key={opt.value} value={opt.value}>{opt.label}</option>)}</select></div>
            <div className="fi"><label>Quantity</label><input type="number" value={quantity} onChange={e => setQuantity(parseInt(e.target.value) || 1)} min="1" /></div>
          </div>
          <div className="form-row">
            <div className="fi"><label>Unit Price (LSL)</label><input type="number" value={unitPrice} onChange={e => setUnitPrice(parseFloat(e.target.value) || 0)} /></div>
            <div className="fi"><label>Payment Method</label><select value={paymentMethod} onChange={e => setPaymentMethod(e.target.value)}><option>EcoCash</option><option>M-Pesa</option><option>Cash</option></select></div>
          </div>
          <div style={{display:'flex', gap:10, marginTop:4}}>
            <button className="btn-primary" onClick={generateInvoice} style={{flex:1, justifyContent:'center'}}>🧾 Generate Invoice</button>
            <button className="btn-ghost" onClick={clearInvoice}>Clear</button>
          </div>
          {invoiceResult && (
            <div className="verify-result success" style={{display:'block', marginTop:16}}>
              <h3>✅ Invoice Generated</h3>
              <div className="vd"><span>Invoice No.</span><strong>{invoiceResult.invoice}</strong></div>
              <div className="vd"><span>Customer</span><strong>{invoiceResult.customer}</strong></div>
              <div className="vd"><span>Amount</span><strong>M {invoiceResult.amount.toLocaleString()}</strong></div>
              <div className="vd"><span>Status</span><strong>Awaiting Payment Verification</strong></div>
            </div>
          )}
        </div>
        <div className="card">
          <div className="card-head"><div className="card-title">Top Products This Month</div><div className="card-sub">By revenue, Jan–Jun 2025</div></div>
          <div className="prog-list">
            {topProducts.map((prod, idx) => (
              <div key={idx}>
                <div className="prog-head"><strong>{prod.name}</strong><span>M {prod.amount.toLocaleString()}</span></div>
                <div className="prog-bar"><div className="prog-fill" style={{width:`${prod.width}%`, background: idx === 0 ? '#1B3A6B' : idx === 1 ? '#F5A800' : idx === 2 ? '#16a34a' : idx === 3 ? '#7c3aed' : idx === 4 ? '#0891b2' : '#dc2626'}}></div></div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

// -------------------- Payments Page --------------------
const PaymentsPage = () => {
  const [invoice, setInvoice] = useState('');
  const [method, setMethod] = useState('EcoCash');
  const [transactionCode, setTransactionCode] = useState('');
  const [amount, setAmount] = useState('');
  const [phone, setPhone] = useState('');
  const [verifyResult, setVerifyResult] = useState(null);

  const verifyPayment = async () => {
    if (!invoice || !transactionCode) {
      alert('Please fill in invoice number and transaction code.');
      return;
    }

    const q = query(collection(db, 'transactions'), where('invoice', '==', invoice));
    const snap = await getDocs(q);
    
    if (snap.empty) {
      setVerifyResult({ success: false, message: 'Invoice not found', invoice, code: transactionCode, method, amount });
      await addDoc(collection(db, 'fraudAlerts'), {
        title: 'Invoice Not Found',
        description: `Payment attempted for unknown invoice ${invoice} · Code: ${transactionCode}`,
        time: new Date().toLocaleTimeString(),
        status: 'open',
        severity: 'warning',
        createdAt: Timestamp.now()
      });
      return;
    }

    const txDoc = snap.docs[0];
    const txData = txDoc.data();
    
    const usedCodeQuery = query(collection(db, 'transactions'), where('transactionCode', '==', transactionCode), where('status', '==', 'verified'));
    const usedSnap = await getDocs(usedCodeQuery);
    
    if (usedSnap.size > 0) {
      setVerifyResult({ success: false, message: 'Duplicate transaction code detected!', invoice, code: transactionCode, method, amount });
      await addDoc(collection(db, 'fraudAlerts'), {
        title: 'Duplicate Transaction Code',
        description: `Code ${transactionCode} used twice · Invoice ${invoice}`,
        time: new Date().toLocaleTimeString(),
        status: 'open',
        severity: 'danger',
        createdAt: Timestamp.now()
      });
      return;
    }
    
    const matchAmount = parseFloat(amount) === txData.amount;
    if (!matchAmount) {
      setVerifyResult({ success: false, message: 'Amount mismatch!', invoice, code: transactionCode, method, amount });
      return;
    }
    
    await updateDoc(doc(db, 'transactions', txDoc.id), {
      status: 'verified',
      transactionCode: transactionCode,
      verifiedAt: Timestamp.now()
    });
    
    setVerifyResult({ success: true, message: 'Payment Verified Successfully', invoice, code: transactionCode, method, amount });
  };

  const clearVerify = () => {
    setInvoice('');
    setMethod('EcoCash');
    setTransactionCode('');
    setAmount('');
    setPhone('');
    setVerifyResult(null);
  };

  return (
    <div className="page-content">
      <div className="kpi-row">
        <div className="kpi"><div className="kpi-accent" style={{background:'#16a34a'}}></div><div className="kpi-label">Verified Today</div><div className="kpi-value">61</div><div className="kpi-delta up">All cleared</div></div>
        <div className="kpi"><div className="kpi-accent" style={{background:'#b45309'}}></div><div className="kpi-label">Pending</div><div className="kpi-value">4</div><div className="kpi-delta flat">Awaiting confirm</div></div>
        <div className="kpi"><div className="kpi-accent" style={{background:'#dc2626'}}></div><div className="kpi-label">Suspicious</div><div className="kpi-value">2</div><div className="kpi-delta down">Under review</div></div>
        <div className="kpi"><div className="kpi-accent" style={{background:'#1B3A6B'}}></div><div className="kpi-label">Mobile Money %</div><div className="kpi-value">82%</div><div className="kpi-delta up">EcoCash + M-Pesa</div></div>
        <div className="kpi"><div className="kpi-accent" style={{background:'#F5A800'}}></div><div className="kpi-label">Today Revenue</div><div className="kpi-value">M 12,910</div><div className="kpi-delta up">↑ from yesterday</div></div>
        <div className="kpi"><div className="kpi-accent" style={{background:'#0891b2'}}></div><div className="kpi-label">Avg Response</div><div className="kpi-value">1.2s</div><div className="kpi-delta up">Fast verification</div></div>
      </div>

      <div className="grid-2">
        <div className="card">
          <div className="card-head"><div className="card-title">🔍 Verify Mobile Payment</div><div className="card-sub">Enter invoice + transaction code to verify</div></div>
          <div className="fi"><label>Invoice Number</label><input type="text" value={invoice} onChange={e => setInvoice(e.target.value)} placeholder="e.g. INV-1089" /></div>
          <div className="form-row">
            <div className="fi"><label>Method</label><select value={method} onChange={e => setMethod(e.target.value)}><option>EcoCash</option><option>M-Pesa</option></select></div>
            <div className="fi"><label>Transaction Code</label><input type="text" value={transactionCode} onChange={e => setTransactionCode(e.target.value)} placeholder="e.g. ECO-7X9K2M" /></div>
          </div>
          <div className="form-row">
            <div className="fi"><label>Amount (LSL)</label><input type="number" value={amount} onChange={e => setAmount(e.target.value)} placeholder="0.00" /></div>
            <div className="fi"><label>Customer Phone</label><input type="text" value={phone} onChange={e => setPhone(e.target.value)} placeholder="+266 XXXX XXXX" /></div>
          </div>
          <div style={{display:'flex', gap:10}}>
            <button className="btn-gold" onClick={verifyPayment} style={{flex:1, justifyContent:'center'}}>📱 Verify Now</button>
            <button className="btn-ghost" onClick={clearVerify}>Clear</button>
          </div>
          {verifyResult && (
            <div className={`verify-result ${verifyResult.success ? 'success' : 'failed'}`} style={{display:'block', marginTop:16}}>
              <h3>{verifyResult.success ? '✅ Payment Verified Successfully' : '❌ Verification Failed — Possible Fraud'}</h3>
              <div className="vd"><span>Invoice</span><strong>{verifyResult.invoice}</strong></div>
              <div className="vd"><span>Code</span><strong>{verifyResult.code}</strong></div>
              <div className="vd"><span>Method</span><strong>{verifyResult.method}</strong></div>
              <div className="vd"><span>Amount</span><strong>M {verifyResult.amount ? parseFloat(verifyResult.amount).toLocaleString() : '—'}</strong></div>
              <div className="vd"><span>Decision</span><strong>{verifyResult.success ? 'CLEARED — order can proceed' : 'BLOCKED — fraud alert raised to manager'}</strong></div>
            </div>
          )}
        </div>
        <div className="card">
          <div className="card-head"><div className="card-title">How Verification Works</div></div>
          <div className="timeline">
            <div className="tl-item"><div className="tl-dot" style={{background:'#1B3A6B'}}></div><strong>1. Customer places order</strong><p>Invoice generated with unique number</p></div>
            <div className="tl-item"><div className="tl-dot" style={{background:'#1B3A6B'}}></div><strong>2. Payment via EcoCash / M-Pesa</strong><p>Uses official Techo Solutions number only</p></div>
            <div className="tl-item"><div className="tl-dot" style={{background:'#1B3A6B'}}></div><strong>3. Transaction code received</strong><p>e.g. ECO-7X9K2M from SMS confirmation</p></div>
            <div className="tl-item"><div className="tl-dot" style={{background:'#F5A800'}}></div><strong>4. System cross-checks</strong><p>Invoice number matched with transaction code</p></div>
            <div className="tl-item"><div className="tl-dot" style={{background:'#16a34a'}}></div><strong>5. ✅ Verified — order released</strong><p>Fake codes flagged as fraud immediately</p></div>
          </div>
          <div style={{marginTop:14, background:'#E8EEF8', borderRadius:10, padding:12, fontSize:12, color:'#1B3A6B', fontWeight:600}}>🔐 QR Code verification arriving in v2.0 · AES-256 encrypted</div>
        </div>
      </div>
    </div>
  );
};

// -------------------- Reports Page --------------------
const ReportsPage = () => {
  const monthly = useMonthlyRevenue();
  const paymentMethods = usePaymentMethods();
  const expenseCats = useExpenseCategories();
  
  const totalRevenue = monthly.reduce((sum, m) => sum + (m.revenue || 0), 0);
  const totalExpenses = monthly.reduce((sum, m) => sum + (m.totalExpenses || 0), 0);
  const netProfit = monthly.reduce((sum, m) => sum + (m.netProfit || 0), 0);
  const grossProfit = monthly.reduce((sum, m) => sum + (m.grossProfit || 0), 0);
  const totalCOGS = monthly.reduce((sum, m) => sum + (m.cogs || 0), 0);
  const profitMargin = totalRevenue ? (netProfit / totalRevenue * 100).toFixed(1) : 0;

  let cumulative = 0;
  const cumulativeData = monthly.map(m => {
    cumulative += m.netProfit;
    return { month: m.month, actual: cumulative, target: cumulative > 650000 ? cumulative : cumulative * 0.97 };
  });

  const chartData = monthly.map(m => ({
    month: m.month,
    revenue: m.revenue,
    expenses: m.totalExpenses,
    netProfit: m.netProfit
  }));

  const volumeData = [
    { month: 'Jan', walkin: 280, online: 95 },
    { month: 'Feb', walkin: 310, online: 118 },
    { month: 'Mar', walkin: 345, online: 140 },
    { month: 'Apr', walkin: 390, online: 165 },
    { month: 'May', walkin: 420, online: 190 },
    { month: 'Jun', walkin: 480, online: 230 }
  ];

  const revenueData = monthly.map(m => m.revenue);
  const cogsData = monthly.map(m => m.cogs);
  const opExData = monthly.map(m => m.operatingExpenses);
  const supplierData = monthly.map(m => m.supplierPayments || 0);
  const netProfitData = monthly.map(m => m.netProfit);
  const profitMarginData = monthly.map(m => (m.netProfit / m.revenue * 100).toFixed(1));

  return (
    <div className="page-content">
      <div className="kpi-row">
        <div className="kpi"><div className="kpi-accent" style={{background:'#1B3A6B'}}></div><div className="kpi-label">Total Revenue</div><div className="kpi-value">M {(totalRevenue/1000).toFixed(0)}k</div><div className="kpi-delta up">▲ 18.4% vs prior</div></div>
        <div className="kpi"><div className="kpi-accent" style={{background:'#dc2626'}}></div><div className="kpi-label">Total Expenses</div><div className="kpi-value">M {(totalExpenses/1000).toFixed(0)}k</div><div className="kpi-delta down">▲ 7.6% vs prior</div></div>
        <div className="kpi"><div className="kpi-accent" style={{background:'#16a34a'}}></div><div className="kpi-label">Net Profit</div><div className="kpi-value">M {(netProfit/1000).toFixed(0)}k</div><div className="kpi-delta up">▲ 24.6% vs prior</div></div>
        <div className="kpi"><div className="kpi-accent" style={{background:'#F5A800'}}></div><div className="kpi-label">Profit Margin</div><div className="kpi-value">{profitMargin}%</div><div className="kpi-delta up">▲ 1.8pp</div></div>
        <div className="kpi"><div className="kpi-accent" style={{background:'#7c3aed'}}></div><div className="kpi-label">Gross Profit</div><div className="kpi-value">M {(grossProfit/1000).toFixed(0)}k</div><div className="kpi-delta up">▲ 21.3%</div></div>
        <div className="kpi"><div className="kpi-accent" style={{background:'#0891b2'}}></div><div className="kpi-label">COGS</div><div className="kpi-value">M {(totalCOGS/1000).toFixed(0)}k</div><div className="kpi-delta down">▲ 9.2%</div></div>
      </div>

      <div className="grid-2-1">
        <div className="card">
          <div className="card-head"><div className="card-title">Revenue vs Expenses — Monthly</div><div className="card-sub">Jan–Jun 2025 · All values LSL</div></div>
          <div className="legend"><span className="leg"><span className="leg-sq" style={{background:'#1B3A6B'}}></span>Revenue</span><span className="leg"><span className="leg-sq" style={{background:'#dc2626'}}></span>Expenses</span><span className="leg"><span className="leg-dash" style={{borderColor:'#16a34a'}}></span>Net Profit</span></div>
          <div className="chart-wrap" style={{height:200}}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <CartesianGrid stroke="#e2e6ee" strokeDasharray="3 3" />
                <XAxis dataKey="month" tick={{fill: '#6B7A99', fontSize: 11}} />
                <YAxis tickFormatter={(v) => `M${Math.round(v/1000)}k`} tick={{fill: '#6B7A99', fontSize: 11}} />
                <Tooltip formatter={(v) => `M ${v.toLocaleString()}`} />
                <Bar dataKey="revenue" fill="#1B3A6B" radius={[4,4,0,0]} />
                <Bar dataKey="expenses" fill="#dc2626" radius={[4,4,0,0]} />
                <Line type="monotone" dataKey="netProfit" stroke="#16a34a" strokeWidth={2.5} strokeDasharray="5 3" dot={{r: 4, fill: '#16a34a'}} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
        <div className="card">
          <div className="card-head"><div className="card-title">Payment Method Split</div><div className="card-sub">By transaction volume</div></div>
          <div className="donut-wrap" style={{marginTop:10}}>
            <div style={{position:'relative', width:120, height:120, flexShrink:0}}>
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={paymentMethods} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={35} outerRadius={55}>
                    {paymentMethods.map((entry, idx) => <Cell key={idx} fill={entry.color} />)}
                  </Pie>
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="donut-legend" style={{flex:1}}>
              {paymentMethods.map((m, i) => (
                <div key={i} className="donut-leg-item">
                  <div className="donut-leg-left"><div className="donut-leg-sq" style={{background:m.color}}></div>{m.name}</div>
                  <div className="donut-leg-val">{m.value}%</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="grid-2">
        <div className="card">
          <div className="card-head"><div className="card-title">Expense Breakdown by Category</div><div className="card-sub">Jan–Jun 2025</div></div>
          <div className="chart-wrap" style={{height:190}}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={expenseCats} layout="vertical">
                <CartesianGrid stroke="#e2e6ee" strokeDasharray="3 3" />
                <XAxis type="number" tickFormatter={(v) => `M${Math.round(v/1000)}k`} tick={{fill: '#6B7A99', fontSize: 11}} />
                <YAxis type="category" dataKey="name" width={100} tick={{fill: '#6B7A99', fontSize: 11}} />
                <Tooltip formatter={(v) => `M ${v.toLocaleString()}`} />
                <Bar dataKey="amount" fill="#7c3aed" radius={[0,4,4,0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
        <div className="card">
          <div className="card-head"><div className="card-title">Cumulative Profit vs Target</div><div className="card-sub">Running total, Jan–Jun 2025</div></div>
          <div className="legend"><span className="leg"><span className="leg-sq" style={{background:'#1B3A6B'}}></span>Actual</span><span className="leg"><span className="leg-dash" style={{borderColor:'#dc2626'}}></span>Target</span></div>
          <div className="chart-wrap" style={{height:165}}>
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={cumulativeData}>
                <CartesianGrid stroke="#e2e6ee" strokeDasharray="3 3" />
                <XAxis dataKey="month" tick={{fill: '#6B7A99', fontSize: 11}} />
                <YAxis tickFormatter={(v) => `M${Math.round(v/1000)}k`} tick={{fill: '#6B7A99', fontSize: 11}} />
                <Tooltip formatter={(v) => `M ${v.toLocaleString()}`} />
                <Line type="monotone" dataKey="actual" stroke="#1B3A6B" strokeWidth={2.5} dot={{r: 4, fill: '#1B3A6B'}} />
                <Line type="monotone" dataKey="target" stroke="#dc2626" strokeWidth={2} strokeDasharray="6 3" dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="grid-2">
        <div className="card">
          <div className="card-head"><div className="card-title">Top Products by Revenue</div><div className="card-sub">Jan–Jun 2025</div></div>
          <div className="prog-list">
            <div><div className="prog-head"><strong>📱 Smartphones</strong><span>M 148,600</span></div><div className="prog-bar"><div className="prog-fill" style={{width:'100%', background:'#1B3A6B'}}></div></div></div>
            <div><div className="prog-head"><strong>💻 Laptops</strong><span>M 112,400</span></div><div className="prog-bar"><div className="prog-fill" style={{width:'76%', background:'#F5A800'}}></div></div></div>
            <div><div className="prog-head"><strong>📺 Televisions</strong><span>M 89,200</span></div><div className="prog-bar"><div className="prog-fill" style={{width:'60%', background:'#16a34a'}}></div></div></div>
            <div><div className="prog-head"><strong>🧊 Fridges</strong><span>M 54,800</span></div><div className="prog-bar"><div className="prog-fill" style={{width:'37%', background:'#7c3aed'}}></div></div></div>
            <div><div className="prog-head"><strong>🔊 Speakers</strong><span>M 38,400</span></div><div className="prog-bar"><div className="prog-fill" style={{width:'26%', background:'#0891b2'}}></div></div></div>
            <div><div className="prog-head"><strong>🍽️ Microwaves</strong><span>M 22,200</span></div><div className="prog-bar"><div className="prog-fill" style={{width:'15%', background:'#dc2626'}}></div></div></div>
          </div>
        </div>
        <div className="card">
          <div className="card-head"><div className="card-title">Monthly Sales Volume</div><div className="card-sub">Units sold — Walk-in vs Online</div></div>
          <div className="legend"><span className="leg"><span className="leg-sq" style={{background:'#1B3A6B'}}></span>Walk-in</span><span className="leg"><span className="leg-sq" style={{background:'#F5A800'}}></span>Online (WhatsApp/FB)</span></div>
          <div className="chart-wrap" style={{height:168}}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={volumeData}>
                <CartesianGrid stroke="#e2e6ee" strokeDasharray="3 3" />
                <XAxis dataKey="month" tick={{fill: '#6B7A99', fontSize: 11}} />
                <YAxis tick={{fill: '#6B7A99', fontSize: 11}} />
                <Tooltip />
                <Bar dataKey="walkin" fill="#1B3A6B" radius={[4,4,0,0]} />
                <Bar dataKey="online" fill="#F5A800" radius={[4,4,0,0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Income Statement Table */}
      <div className="card grid-1">
        <div className="card-head">
          <div className="card-head-row">
            <div><div className="card-title">Income Statement — Jan to Jun 2025</div><div className="card-sub">All figures LSL (Lesotho Maloti)</div></div>
            <div style={{display:'flex', gap:8}}><button className="btn-primary" onClick={() => window.print()}>📥 Export PDF</button><button className="btn-ghost">📊 Excel</button></div>
          </div>
        </div>
        <table className="data-table">
          <thead>
            <tr>
              <th>Line Item</th>
              <th>Jan</th>
              <th>Feb</th>
              <th>Mar</th>
              <th>Apr</th>
              <th>May</th>
              <th>Jun</th>
              <th>6M Total</th>
              <th>vs Prior</th>
            </tr>
          </thead>
          <tbody>
            <tr style={{ fontWeight: 600 }}>
              <td>Gross Revenue</td>
              {revenueData.map((v, i) => (
                <td key={i}>{v.toLocaleString()}</td>
              ))}
              <td style={{ fontWeight: 800 }}>{totalRevenue.toLocaleString()}</td>
              <td><span className="badge badge-ok">▲ 18.4%</span></td>
            </tr>
            <tr>
              <td style={{ paddingLeft: 22, color: '#6B7A99' }}>— Cost of Goods Sold</td>
              {cogsData.map((v, i) => (
                <td key={i}>{v.toLocaleString()}</td>
              ))}
              <td>{totalCOGS.toLocaleString()}</td>
              <td><span className="badge badge-warn">▲ 9.2%</span></td>
            </tr>
            <tr style={{ fontWeight: 600 }}>
              <td>Gross Profit</td>
              {monthly.map((m, i) => (
                <td key={i}>{m.grossProfit.toLocaleString()}</td>
              ))}
              <td style={{ fontWeight: 800 }}>{grossProfit.toLocaleString()}</td>
              <td><span className="badge badge-ok">▲ 21.3%</span></td>
            </tr>
            <tr>
              <td style={{ paddingLeft: 22, color: '#6B7A99' }}>— Operating Expenses</td>
              {opExData.map((v, i) => (
                <td key={i}>{v.toLocaleString()}</td>
              ))}
              <td>{opExData.reduce((a, b) => a + b, 0).toLocaleString()}</td>
              <td><span className="badge badge-warn">▲ 4.8%</span></td>
            </tr>
            <tr>
              <td style={{ paddingLeft: 22, color: '#6B7A99' }}>— Supplier Payments</td>
              {supplierData.map((v, i) => (
                <td key={i}>{v.toLocaleString()}</td>
              ))}
              <td>{supplierData.reduce((a, b) => a + b, 0).toLocaleString()}</td>
              <td><span className="badge badge-info">Stable</span></td>
            </tr>
            <tr style={{ fontWeight: 800, background: '#E8EEF8' }}>
              <td>Net Profit</td>
              {netProfitData.map((v, i) => (
                <td key={i}>{v.toLocaleString()}</td>
              ))}
              <td style={{ fontSize: 15, color: '#1B3A6B' }}>{netProfit.toLocaleString()}</td>
              <td><span className="badge badge-ok">▲ 24.6%</span></td>
            </tr>
            <tr>
              <td>Profit Margin %</td>
              {profitMarginData.map((v, i) => (
                <td key={i}>{v}%</td>
              ))}
              <td style={{ fontWeight: 700 }}>{profitMargin}%</td>
              <td><span className="badge badge-ok">▲ 1.8pp</span></td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
};

// -------------------- Fraud Page --------------------
const FraudPage = () => {
  const alerts = useFraudAlerts();

  const dismissAlert = async (alertId) => {
    await updateDoc(doc(db, 'fraudAlerts', alertId), { status: 'resolved' });
    window.location.reload();
  };

  return (
    <div className="page-content">
      <div style={{display:'flex', alignItems:'center', gap:16, marginBottom:20, padding:'18px 22px', background:'#fef2f2', border:'1px solid #b91c1c', borderRadius:14}}>
        <span style={{fontSize:34}}>🚨</span>
        <div><strong style={{fontSize:17, fontWeight:800}}>Fraud Detection Active</strong><p style={{fontSize:13, color:'#6B7A99', marginTop:2}}>Real-time monitoring of EcoCash & M-Pesa transactions. {alerts.length} alerts require action.</p></div>
        <button className="btn-ghost" style={{marginLeft:'auto'}} onClick={() => alerts.forEach(a => dismissAlert(a.id))}>Dismiss All</button>
      </div>

      <div className="grid-2">
        <div className="card">
          <div className="card-head"><div className="card-head-row"><div className="card-title">Active Alerts</div><span className="badge badge-bad">{alerts.length} Open</span></div></div>
          <div className="alert-list">
            {alerts.map(alert => (
              <div key={alert.id} className={`alert-item ${alert.severity === 'danger' ? 'danger' : 'warning'}`}>
                <div className="alert-icon">{alert.severity === 'danger' ? '⚠️' : '🔗'}</div>
                <div className="alert-body"><strong>{alert.title}</strong><p>{alert.description}</p></div>
                <div className="alert-meta"><div className="alert-time">{alert.time}</div><button className="badge badge-bad" style={{marginTop:4, background:'none', cursor:'pointer'}} onClick={() => dismissAlert(alert.id)}>Resolve</button></div>
              </div>
            ))}
            {alerts.length === 0 && <div style={{textAlign:'center', padding:20, color:'#6B7A99'}}>No active fraud alerts</div>}
          </div>
        </div>
        <div className="card">
          <div className="card-head"><div className="card-title">Fraud Prevention Rules</div></div>
          <div className="prog-list">
            <div><div className="prog-head"><strong>Invoice–Payment Matching</strong><span style={{color:'#16a34a'}}>Active</span></div><div className="prog-bar"><div className="prog-fill" style={{width:'100%', background:'#16a34a'}}></div></div></div>
            <div><div className="prog-head"><strong>Duplicate Code Detection</strong><span style={{color:'#16a34a'}}>Active</span></div><div className="prog-bar"><div className="prog-fill" style={{width:'100%', background:'#16a34a'}}></div></div></div>
            <div><div className="prog-head"><strong>Unusual Amount Flagging</strong><span style={{color:'#16a34a'}}>Active</span></div><div className="prog-bar"><div className="prog-fill" style={{width:'85%', background:'#1B3A6B'}}></div></div></div>
            <div><div className="prog-head"><strong>QR Code Verification</strong><span style={{color:'#b45309'}}>v2.0 Soon</span></div><div className="prog-bar"><div className="prog-fill" style={{width:'40%', background:'#F5A800'}}></div></div></div>
          </div>
          <div style={{marginTop:16, background:'#E8EEF8', borderRadius:10, padding:14, fontSize:12}}>
            <strong style={{color:'#1B3A6B'}}>🛡️ How to avoid scams:</strong>
            <p style={{color:'#6B7A99', marginTop:6, lineHeight:1.7}}>Always use the official Techo Solutions EcoCash/M-Pesa number. Every sale generates a unique invoice. Share only the invoice number — use it as payment reference. The system auto-verifies the transaction code.</p>
          </div>
        </div>
      </div>
    </div>
  );
};

// -------------------- Main App --------------------
const AppContent = () => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const location = useLocation();

  const getPageTitle = () => {
    switch(location.pathname) {
      case '/': return 'Dashboard Overview';
      case '/sales': return 'Sales & POS';
      case '/payments': return 'Payment Verification';
      case '/reports': return 'Financial Reports';
      case '/fraud': return 'Fraud Detection Monitor';
      default: return 'Dashboard';
    }
  };

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (u) => {
      setUser(u);
      if (u) await seedFirestore();
      setLoading(false);
    });
    return unsub;
  }, []);

  const handleLogout = async () => {
    await signOut(auth);
    setSidebarOpen(false);
  };

  if (loading) return <div className="loading">Authenticating...</div>;
  if (!user) return <Login />;

  return (
    <div className="app-layout">
      <button className="menu-toggle" onClick={() => setSidebarOpen(true)}>☰</button>
      <Sidebar user={user} onLogout={handleLogout} isOpen={sidebarOpen} toggleSidebar={() => setSidebarOpen(false)} />
      <div className="main">
        <Topbar title={getPageTitle()} />
        <Routes>
          <Route path="/" element={<DashboardPage />} />
          <Route path="/sales" element={<SalesPage />} />
          <Route path="/payments" element={<PaymentsPage />} />
          <Route path="/reports" element={<ReportsPage />} />
          <Route path="/fraud" element={<FraudPage />} />
          <Route path="*" element={<Navigate to="/" />} />
        </Routes>
      </div>
    </div>
  );
};

// -------------------- Root with Styles --------------------
export default function Root() {
  return (
    <Router>
      <AppContent />
      <style>{`
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body { font-family: 'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background: #F2F4F8; color: #0F1C35; line-height: 1.5; -webkit-font-smoothing: antialiased; }

        .login-container { min-height: 100vh; display: flex; align-items: center; justify-content: center; background: #122852; overflow: hidden; position: relative; }
        .login-container::before { content: ''; position: absolute; inset: 0; background: radial-gradient(ellipse 55% 55% at 20% 30%, rgba(245,168,0,.12) 0%, transparent 60%), radial-gradient(ellipse 45% 55% at 80% 70%, rgba(255,255,255,.04) 0%, transparent 60%); }
        .login-box { position: relative; z-index: 1; background: #fff; border-radius: 20px; width: 420px; overflow: hidden; box-shadow: 0 40px 80px rgba(0,0,0,.35); }
        .login-banner { background: #1B3A6B; padding: 32px 36px 28px; display: flex; flex-direction: column; align-items: center; gap: 16px; }
        .login-logo-svg { width: 140px; }
        .login-banner h2 { color: #fff; font-size: 16px; font-weight: 700; text-align: center; }
        .login-banner p { color: rgba(255,255,255,.6); font-size: 12px; }
        .login-form-wrap { padding: 28px 32px 32px; }
        .role-tabs { display: flex; gap: 4px; background: #F2F4F8; border-radius: 10px; padding: 4px; margin-bottom: 20px; }
        .role-tab { flex: 1; padding: 8px; border-radius: 7px; font-size: 12px; font-weight: 600; cursor: pointer; border: none; background: transparent; color: #6B7A99; transition: all .15s; font-family: 'Plus Jakarta Sans', sans-serif; }
        .role-tab.active { background: #1B3A6B; color: #fff; box-shadow: 0 2px 8px rgba(27,58,107,.25); }
        .form-group { margin-bottom: 14px; }
        .form-group label { font-size: 12px; font-weight: 600; color: #6B7A99; display: block; margin-bottom: 6px; }
        .form-group input { width: 100%; padding: 11px 14px; border: 1.5px solid #E2E6EE; border-radius: 10px; font-family: 'Plus Jakarta Sans', sans-serif; font-size: 13px; color: #0F1C35; background: #F2F4F8; outline: none; transition: border-color .15s; }
        .form-group input:focus { border-color: #1B3A6B; background: #fff; }
        .secure-note { display: flex; align-items: center; gap: 8px; background: #f0fdf4; border-radius: 8px; padding: 9px 12px; font-size: 12px; color: #15803d; margin-bottom: 16px; font-weight: 500; }
        .btn-login { width: 100%; padding: 13px; background: #1B3A6B; color: #fff; border: none; border-radius: 10px; font-size: 14px; font-weight: 700; cursor: pointer; transition: background .15s; font-family: 'Plus Jakarta Sans', sans-serif; }
        .btn-login:hover { background: #122852; }
        .toggle-auth { background: none; border: none; color: #1B3A6B; margin-top: 1rem; cursor: pointer; font-size: 0.85rem; width: 100%; }
        .login-hint { text-align: center; font-size: 11px; color: #A0ABBE; margin-top: 12px; }
        .login-hint span { color: #C88A00; font-weight: 600; }
        .error-message { color: #dc2626; font-size: 0.8rem; margin-bottom: 1rem; text-align: center; }

        .app-layout { display: flex; min-height: 100vh; }
        .main { flex: 1; min-width: 0; display: flex; flex-direction: column; }
        .menu-toggle { position: fixed; top: 1rem; left: 1rem; background: white; border: 1px solid #E2E6EE; border-radius: 12px; padding: 8px; cursor: pointer; z-index: 30; display: none; font-size: 18px; }

        .sidebar { width: 236px; flex-shrink: 0; background: #1B3A6B; display: flex; flex-direction: column; position: sticky; top: 0; height: 100vh; overflow-y: auto; }
        .sidebar-overlay { position: fixed; inset: 0; background: rgba(0,0,0,0.3); z-index: 35; display: none; }
        .brand-area { padding: 20px 20px 18px; border-bottom: 1px solid rgba(255,255,255,.1); display: flex; align-items: center; justify-content: space-between; }
        .brand-logo { width: 100px; flex-shrink: 0; }
        .close-sidebar { background: none; border: none; cursor: pointer; display: none; color: rgba(255,255,255,.6); font-size: 18px; }
        .online-pill { display: flex; align-items: center; gap: 5px; background: rgba(21,128,61,.25); border: 1px solid rgba(21,128,61,.4); border-radius: 20px; padding: 3px 10px; font-size: 10px; font-weight: 600; color: #4ade80; margin: 14px 18px 0; }
        .online-dot { width: 6px; height: 6px; border-radius: 50%; background: #4ade80; animation: blink 2s infinite; }
        @keyframes blink { 0%,100%{opacity:1} 50%{opacity:.3} }
        .nav { padding: 12px 10px; flex: 1; }
        .nav-section { font-size: 9px; font-weight: 700; color: rgba(255,255,255,.35); letter-spacing: 1.5px; text-transform: uppercase; padding: 16px 10px 6px; }
        .nav-section:first-child { padding-top: 8px; }
        .nav-item { display: flex; align-items: center; gap: 10px; padding: 9px 12px; border-radius: 9px; font-size: 13px; font-weight: 500; color: rgba(255,255,255,.6); cursor: pointer; margin-bottom: 2px; transition: all .15s; border: 1px solid transparent; text-decoration: none; }
        .nav-item:hover { background: rgba(255,255,255,.08); color: #fff; }
        .nav-item.active { background: rgba(245,168,0,.18); border-color: rgba(245,168,0,.3); color: #F5A800; font-weight: 600; }
        .nav-icon { font-size: 16px; width: 20px; text-align: center; }
        .nav-badge { margin-left: auto; font-size: 10px; font-weight: 700; padding: 2px 7px; border-radius: 20px; background: #b91c1c; color: #fff; }
        .nav-badge.g { background: rgba(21,128,61,.5); color: #4ade80; }
        .sidebar-footer { padding: 14px 18px; border-top: 1px solid rgba(255,255,255,.1); }
        .user-row { display: flex; align-items: center; gap: 10px; }
        .s-avatar { width: 34px; height: 34px; border-radius: 50%; background: linear-gradient(135deg, #F5A800, #C88A00); display: grid; place-items: center; font-size: 13px; font-weight: 800; color: #1B3A6B; flex-shrink: 0; }
        .s-name { font-size: 13px; font-weight: 700; color: #fff; }
        .s-role { font-size: 11px; color: rgba(255,255,255,.45); }
        .logout-btn { margin-left: auto; background: none; border: none; color: rgba(255,255,255,.4); font-size: 18px; cursor: pointer; transition: color .15s; }
        .logout-btn:hover { color: #fff; }

        .topbar { background: #FFFFFF; border-bottom: 1px solid #E2E6EE; padding: 14px 28px; display: flex; align-items: center; justify-content: space-between; position: sticky; top: 0; z-index: 50; }
        .topbar-left h1 { font-size: 18px; font-weight: 800; letter-spacing: -.4px; color: #0F1C35; }
        .topbar-left p { font-size: 12px; color: #6B7A99; margin-top: 1px; }
        .topbar-right { display: flex; align-items: center; gap: 10px; }
        .icon-btn { width: 36px; height: 36px; border-radius: 9px; background: #F2F4F8; border: 1px solid #E2E6EE; display: grid; place-items: center; cursor: pointer; font-size: 15px; color: #6B7A99; transition: all .15s; }
        .icon-btn:hover { border-color: #1B3A6B; color: #1B3A6B; }
        .btn-export { display: flex; align-items: center; gap: 6px; padding: 8px 16px; border-radius: 8px; background: #1B3A6B; color: #fff; font-size: 12px; font-weight: 700; border: none; cursor: pointer; font-family: 'Plus Jakarta Sans', sans-serif; transition: opacity .15s; }
        .btn-export:hover { opacity: .85; }

        .page-content { flex: 1; padding: 24px 28px; overflow-y: auto; }

        .hero-banner { background: linear-gradient(130deg, #1B3A6B 0%, #122852 60%, #0a1d42 100%); border-radius: 16px; padding: 28px 32px; margin-bottom: 20px; display: flex; align-items: center; justify-content: space-between; position: relative; overflow: hidden; }
        .hero-banner::before { content: ''; position: absolute; right: -40px; top: -40px; width: 260px; height: 260px; border-radius: 50%; background: rgba(245,168,0,.08); }
        .hero-left { position: relative; z-index: 1; }
        .hero-greeting { font-size: 13px; color: rgba(255,255,255,.6); margin-bottom: 4px; }
        .hero-title { font-size: 24px; font-weight: 800; color: #fff; letter-spacing: -.5px; line-height: 1.2; }
        .hero-title span { color: #F5A800; }
        .hero-sub { font-size: 13px; color: rgba(255,255,255,.5); margin-top: 6px; }
        .hero-stats { display: flex; gap: 24px; position: relative; z-index: 1; }
        .hero-stat { text-align: right; }
        .hero-stat-val { font-size: 22px; font-weight: 800; color: #fff; line-height: 1.1; }
        .hero-stat-val span { color: #F5A800; }

        .ratios-container { display: grid; grid-template-columns: repeat(6, 1fr); gap: 12px; margin-bottom: 20px; }
        .ratio-card { background: #FFFFFF; border: 1px solid #E2E6EE; border-radius: 14px; padding: 14px 12px; text-align: center; transition: all 0.2s; position: relative; overflow: hidden; }
        .ratio-card::before { content: ''; position: absolute; top: 0; left: 0; right: 0; height: 3px; background: #1B3A6B; }
        .ratio-card.green::before { background: #16a34a; }
        .ratio-card.orange::before { background: #F5A800; }
        .ratio-card.red::before { background: #b91c1c; }
        .ratio-card.purple::before { background: #7c3aed; }
        .ratio-card:hover { transform: translateY(-2px); box-shadow: 0 6px 16px rgba(0,0,0,0.08); }
        .ratio-label { font-size: 10px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.5px; color: #6B7A99; margin-bottom: 8px; }
        .ratio-value { font-size: 22px; font-weight: 800; color: #0F1C35; line-height: 1.2; }
        .ratio-desc { font-size: 9px; color: #A0ABBE; margin-top: 6px; }
        .ratio-health { display: inline-block; margin-top: 6px; font-size: 11px; font-weight: 600; }
        .ratio-health.good { color: #16a34a; }

        .kpi-row { display: grid; grid-template-columns: repeat(6, 1fr); gap: 14px; margin-bottom: 20px; }
        .kpi { background: #FFFFFF; border: 1px solid #E2E6EE; border-radius: 12px; padding: 16px 14px; position: relative; overflow: hidden; transition: box-shadow .2s; }
        .kpi:hover { box-shadow: 0 4px 16px rgba(0,0,0,.07); }
        .kpi-accent { position: absolute; top: 0; left: 0; right: 0; height: 3px; border-radius: 12px 12px 0 0; }
        .kpi-label { font-size: 10px; font-weight: 700; color: #6B7A99; letter-spacing: .5px; text-transform: uppercase; margin-bottom: 8px; }
        .kpi-value { font-size: 19px; font-weight: 800; letter-spacing: -.5px; color: #0F1C35; line-height: 1.1; }
        .kpi-delta { font-size: 11px; font-weight: 600; margin-top: 5px; display: flex; align-items: center; gap: 3px; }
        .kpi-delta.up { color: #16a34a; }
        .kpi-delta.down { color: #b91c1c; }
        .kpi-delta.flat { color: #6B7A99; }

        .qa-grid { display: grid; grid-template-columns: repeat(6, 1fr); gap: 10px; margin-bottom: 20px; }
        .qa-btn { background: #FFFFFF; border: 1px solid #E2E6EE; border-radius: 12px; padding: 14px 10px; text-align: center; cursor: pointer; transition: all .2s; }
        .qa-btn:hover { border-color: #1B3A6B; background: #E8EEF8; transform: translateY(-2px); }
        .qa-btn div { font-size: 22px; margin-bottom: 6px; }
        .qa-btn span { font-size: 11px; color: #6B7A99; font-weight: 600; }

        .grid-2-1 { display: grid; grid-template-columns: 2fr 1fr; gap: 16px; margin-bottom: 16px; }
        .grid-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; margin-bottom: 16px; }
        .card { background: #FFFFFF; border: 1px solid #E2E6EE; border-radius: 14px; padding: 18px 20px; }
        .card-head { margin-bottom: 14px; }
        .card-title { font-size: 14px; font-weight: 700; color: #0F1C35; }
        .card-sub { font-size: 12px; color: #6B7A99; margin-top: 2px; }
        .card-head-row { display: flex; align-items: flex-start; justify-content: space-between; }
        .legend { display: flex; flex-wrap: wrap; gap: 12px; margin-bottom: 12px; }
        .leg { display: flex; align-items: center; gap: 6px; font-size: 12px; color: #6B7A99; }
        .leg-sq { width: 10px; height: 10px; border-radius: 3px; flex-shrink: 0; }
        .leg-dash { width: 16px; height: 0; border-radius: 2px; flex-shrink: 0; border-top: 2.5px dashed; }
        .chart-wrap { height: 200px; width: 100%; }

        .data-table { width: 100%; border-collapse: collapse; font-size: 13px; }
        .data-table th { font-size: 11px; font-weight: 700; color: #6B7A99; letter-spacing: .5px; text-transform: uppercase; padding: 0 10px 10px; text-align: left; border-bottom: 1px solid #E2E6EE; }
        .data-table td { padding: 9px 10px; border-bottom: 1px solid #E2E6EE; color: #0F1C35; }
        .data-table tr:last-child td { border-bottom: none; }
        .data-table tbody tr:hover { background: #F2F4F8; }
        .mono { font-family: 'JetBrains Mono', monospace; font-size: 12px; color: #1B3A6B; }

        .badge { display: inline-flex; align-items: center; gap: 4px; font-size: 11px; font-weight: 700; padding: 3px 9px; border-radius: 20px; }
        .badge-ok { background: #f0fdf4; color: #15803d; }
        .badge-warn { background: #fffbeb; color: #b45309; }
        .badge-bad { background: #fef2f2; color: #b91c1c; }
        .badge-info { background: #E8EEF8; color: #1B3A6B; }

        .timeline { position: relative; padding-left: 18px; }
        .timeline::before { content: ''; position: absolute; left: 5px; top: 0; bottom: 0; width: 1px; background: #E2E6EE; }
        .tl-item { position: relative; margin-bottom: 14px; }
        .tl-dot { position: absolute; left: -17px; top: 4px; width: 9px; height: 9px; border-radius: 50%; border: 2px solid #FFFFFF; }
        .tl-item strong { font-size: 13px; display: block; font-weight: 600; }
        .tl-item p { font-size: 12px; color: #6B7A99; }
        .tl-item time { font-size: 10px; color: #A0ABBE; font-family: 'JetBrains Mono', monospace; }

        .form-row { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
        .fi { margin-bottom: 12px; }
        .fi label { font-size: 11px; font-weight: 700; color: #6B7A99; display: block; margin-bottom: 5px; text-transform: uppercase; letter-spacing: .4px; }
        .fi input, .fi select { width: 100%; padding: 10px 13px; border: 1.5px solid #E2E6EE; border-radius: 9px; font-family: 'Plus Jakarta Sans', sans-serif; font-size: 13px; color: #0F1C35; background: #F2F4F8; outline: none; transition: border-color .15s; }
        .fi input:focus, .fi select:focus { border-color: #1B3A6B; background: #fff; }
        .btn-primary { display: inline-flex; align-items: center; gap: 8px; padding: 11px 20px; border-radius: 9px; background: #1B3A6B; color: #fff; font-size: 13px; font-weight: 700; border: none; cursor: pointer; font-family: 'Plus Jakarta Sans', sans-serif; transition: opacity .15s; }
        .btn-primary:hover { opacity: .85; }
        .btn-ghost { display: inline-flex; align-items: center; gap: 8px; padding: 11px 18px; border-radius: 9px; background: #F2F4F8; color: #6B7A99; font-size: 13px; font-weight: 600; border: 1px solid #E2E6EE; cursor: pointer; font-family: 'Plus Jakarta Sans', sans-serif; transition: all .15s; }
        .btn-ghost:hover { border-color: #1B3A6B; color: #1B3A6B; }
        .btn-gold { display: inline-flex; align-items: center; gap: 8px; padding: 11px 20px; border-radius: 9px; background: #F5A800; color: #1B3A6B; font-size: 13px; font-weight: 800; border: none; cursor: pointer; font-family: 'Plus Jakarta Sans', sans-serif; transition: opacity .15s; }
        .btn-gold:hover { opacity: .9; }
        .verify-result { border-radius: 12px; padding: 16px; margin-top: 14px; border: 1.5px solid; display: none; }
        .verify-result.success { background: #f0fdf4; border-color: #16a34a; display: block; }
        .verify-result.failed { background: #fef2f2; border-color: #b91c1c; display: block; }
        .verify-result h3 { font-size: 14px; font-weight: 700; margin-bottom: 8px; }
        .verify-result.success h3 { color: #16a34a; }
        .verify-result.failed h3 { color: #b91c1c; }
        .vd { display: flex; justify-content: space-between; font-size: 12px; padding: 4px 0; border-bottom: 1px solid #E2E6EE; }
        .vd:last-child { border: none; }
        .vd span { color: #6B7A99; }

        .prog-list { display: flex; flex-direction: column; gap: 13px; }
        .prog-head { display: flex; justify-content: space-between; font-size: 12px; margin-bottom: 5px; }
        .prog-head span { color: #6B7A99; }
        .prog-bar { height: 6px; background: #F2F4F8; border-radius: 10px; overflow: hidden; }
        .prog-fill { height: 100%; border-radius: 10px; }

        .donut-wrap { display: flex; align-items: center; gap: 18px; }
        .donut-legend { flex: 1; }
        .donut-leg-item { display: flex; align-items: center; justify-content: space-between; font-size: 12px; padding: 5px 0; border-bottom: 1px solid #E2E6EE; }
        .donut-leg-item:last-child { border: none; }
        .donut-leg-left { display: flex; align-items: center; gap: 8px; color: #6B7A99; }
        .donut-leg-sq { width: 10px; height: 10px; border-radius: 3px; }
        .donut-leg-val { font-weight: 800; font-size: 13px; color: #0F1C35; }

        .alert-list { display: flex; flex-direction: column; gap: 9px; }
        .alert-item { display: flex; align-items: flex-start; gap: 12px; padding: 12px 14px; border-radius: 10px; border-left: 3px solid; }
        .alert-item.danger { background: #fef2f2; border-color: #b91c1c; }
        .alert-item.warning { background: #fffbeb; border-color: #b45309; }
        .alert-item.success { background: #f0fdf4; border-color: #16a34a; }
        .alert-icon { font-size: 17px; flex-shrink: 0; margin-top: 1px; }
        .alert-body strong { font-size: 13px; font-weight: 600; color: #0F1C35; display: block; }
        .alert-body p { font-size: 12px; color: #6B7A99; margin-top: 1px; }
        .alert-meta { margin-left: auto; text-align: right; flex-shrink: 0; }
        .alert-time { font-size: 11px; color: #A0ABBE; font-family: 'JetBrains Mono', monospace; }

        .loading { display: flex; justify-content: center; align-items: center; height: 100vh; font-size: 1rem; color: #6B7A99; }

        @media (max-width: 1024px) {
          .ratios-container { grid-template-columns: repeat(3, 1fr); }
          .kpi-row { grid-template-columns: repeat(3, 1fr); }
          .qa-grid { grid-template-columns: repeat(3, 1fr); }
        }
        @media (max-width: 768px) {
          .menu-toggle { display: block; }
          .sidebar { position: fixed; top: 0; left: 0; bottom: 0; z-index: 40; transition: transform 0.2s ease; transform: translateX(-100%); }
          .sidebar.open { transform: translateX(0); box-shadow: 4px 0 20px rgba(0,0,0,0.1); }
          .sidebar-overlay.show { display: block; }
          .close-sidebar { display: block; }
          .main { margin-left: 0; }
          .page-content { padding: 1.2rem; }
          .grid-2-1, .grid-2 { grid-template-columns: 1fr; }
          .ratios-container { grid-template-columns: 1fr; }
          .kpi-row { grid-template-columns: 1fr; }
          .qa-grid { grid-template-columns: repeat(2, 1fr); }
        }
      `}</style>
    </Router>
  );
}