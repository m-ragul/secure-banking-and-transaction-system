import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { LogOut, Send, Activity, Wallet, Bell, Shield } from 'lucide-react';

const Dashboard = () => {
  const [account, setAccount] = useState(null);
  const [transactions, setTransactions] = useState([]);
  const [destAccount, setDestAccount] = useState('');
  const [amount, setAmount] = useState('');
  const [transferMsg, setTransferMsg] = useState({ text: '', type: '' });
  const [liveNotifications, setLiveNotifications] = useState([]);
  const navigate = useNavigate();

  const user = JSON.parse(localStorage.getItem('user'));
  const token = localStorage.getItem('token');

  useEffect(() => {
    if (!token) {
      navigate('/login');
      return;
    }

    const fetchAccountData = async () => {
      try {
        const config = { headers: { Authorization: `Bearer ${token}` } };
        const accRes = await axios.get('http://localhost:8080/api/accounts', config);
        let currentAccount = null;
        
        if (accRes.data.length === 0) {
          const newAccRes = await axios.post('http://localhost:8080/api/accounts', {}, config);
          currentAccount = newAccRes.data;
        } else {
          currentAccount = accRes.data[0];
        }
        
        setAccount(currentAccount);

        if (currentAccount) {
          const txRes = await axios.get(`http://localhost:8080/api/transactions/account/${currentAccount.id}`, config);
          setTransactions(txRes.data);
        }
      } catch (err) {
        if (err.response?.status === 401) navigate('/login');
      }
    };

    fetchAccountData();

    // Setup SSE for real-time monitoring
    const eventSource = new EventSource('http://localhost:8080/api/monitoring/stream');
    eventSource.addEventListener('transaction', (event) => {
      const newTx = JSON.parse(event.data);
      setLiveNotifications((prev) => [newTx, ...prev].slice(0, 5));
      
      setAccount(prevObj => {
        if (prevObj && (newTx.sourceAccount?.id === prevObj.id || newTx.destinationAccount?.id === prevObj.id)) {
           fetchAccountData();
        }
        return prevObj;
      });
    });

    return () => {
      eventSource.close();
    };
  }, [navigate, token]);

  const handleTransfer = async (e) => {
    e.preventDefault();
    setTransferMsg({ text: '', type: '' });
    try {
      const config = { headers: { Authorization: `Bearer ${token}` } };
      await axios.post(`http://localhost:8080/api/transactions/transfer/${account.id}`, {
        destinationAccountNumber: destAccount,
        amount: parseFloat(amount)
      }, config);
      
      setTransferMsg({ text: 'Transfer successful!', type: 'success' });
      setDestAccount('');
      setAmount('');
      
      const txRes = await axios.get(`http://localhost:8080/api/transactions/account/${account.id}`, config);
      setTransactions(txRes.data);
      
      const accRes = await axios.get('http://localhost:8080/api/accounts', config);
      setAccount(accRes.data[0]);

    } catch (err) {
      setTransferMsg({ text: err.response?.data || 'Transfer failed', type: 'error' });
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    navigate('/login');
  };

  if (!account) return <div className="min-h-screen flex items-center justify-center">Loading...</div>;

  return (
    <div className="min-h-screen" style={{ background: 'var(--bg-primary)', paddingBottom: '3rem' }}>
      {/* Navbar */}
      <nav style={{ background: 'var(--glass-bg)', backdropFilter: 'blur(10px)', borderBottom: '1px solid var(--border-color)', padding: '1rem 2rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', position: 'sticky', top: 0, zIndex: 50 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <Shield size={28} color="var(--accent-color)" />
          <h1 style={{ fontSize: '1.25rem', fontWeight: 700, margin: 0 }}>BankingApp</h1>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '1.5rem' }}>
          <span style={{ color: 'var(--text-secondary)' }}>Welcome, {user?.username}</span>
          <button onClick={handleLogout} className="btn btn-secondary" style={{ padding: '0.5rem 1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <LogOut size={16} /> Logout
          </button>
        </div>
      </nav>

      <div style={{ maxWidth: '1200px', margin: '0 auto', padding: '2rem', display: 'grid', gridTemplateColumns: '1fr 350px', gap: '2rem' }}>
        
        {/* Main Content */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
          {/* Balance Card */}
          <div className="glass-panel" style={{ padding: '2.5rem', background: 'var(--accent-gradient)', border: 'none' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '1rem' }}>
              <Wallet size={24} color="rgba(255,255,255,0.8)" />
              <h2 style={{ color: 'rgba(255,255,255,0.9)', fontSize: '1.1rem', fontWeight: 500, margin: 0 }}>Total Balance</h2>
            </div>
            <div style={{ fontSize: '3rem', fontWeight: 700, color: 'white', marginBottom: '0.5rem' }}>
              ${account.balance.toLocaleString('en-US', { minimumFractionDigits: 2 })}
            </div>
            <div style={{ color: 'rgba(255,255,255,0.8)', fontSize: '0.9rem' }}>
              Account Number: <span style={{ fontFamily: 'monospace', letterSpacing: '1px', fontWeight: 600 }}>{account.accountNumber}</span>
            </div>
          </div>

          {/* Transfer Form */}
          <div className="glass-panel card">
            <h3 style={{ fontSize: '1.25rem', fontWeight: 600, marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
              <Send size={20} color="var(--accent-color)" /> Send Money
            </h3>
            
            {transferMsg.text && (
              <div style={{ 
                background: transferMsg.type === 'success' ? 'rgba(16, 185, 129, 0.1)' : 'rgba(239, 68, 68, 0.1)', 
                color: transferMsg.type === 'success' ? 'var(--success)' : 'var(--danger)', 
                padding: '1rem', borderRadius: '8px', marginBottom: '1.5rem',
                border: `1px solid ${transferMsg.type === 'success' ? 'rgba(16,185,129,0.2)' : 'rgba(239,68,68,0.2)'}`
              }}>
                {transferMsg.text}
              </div>
            )}

            <form onSubmit={handleTransfer} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr auto', gap: '1rem', alignItems: 'end' }}>
              <div>
                <label className="form-label" style={{ fontSize: '0.9rem' }}>Destination Account</label>
                <input 
                  type="text" 
                  className="input-field" 
                  style={{ width: '100%', padding: '0.75rem 1rem', boxSizing: 'border-box' }}
                  value={destAccount} 
                  onChange={(e) => setDestAccount(e.target.value)} 
                  placeholder="e.g. AC6F2B9D" 
                  required 
                />
              </div>
              <div>
                <label className="form-label" style={{ fontSize: '0.9rem' }}>Amount ($)</label>
                <input 
                  type="number" 
                  className="input-field" 
                  style={{ width: '100%', padding: '0.75rem 1rem', boxSizing: 'border-box' }}
                  value={amount} 
                  onChange={(e) => setAmount(e.target.value)} 
                  placeholder="0.00" 
                  min="0.01"
                  step="0.01"
                  required 
                />
              </div>
              <button type="submit" className="btn btn-primary" style={{ height: '42px', padding: '0 1.5rem' }}>
                Transfer
              </button>
            </form>
          </div>

          {/* Transactions List */}
          <div className="glass-panel card">
            <h3 style={{ fontSize: '1.25rem', fontWeight: 600, marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
              <Activity size={20} color="var(--accent-color)" /> Recent Transactions
            </h3>
            
            {transactions.length === 0 ? (
              <p style={{ color: 'var(--text-secondary)', textAlign: 'center', padding: '2rem 0' }}>No transactions found.</p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                {transactions.map(tx => {
                  const isSender = tx.sourceAccount?.id === account.id;
                  return (
                    <div key={tx.id} style={{ 
                      display: 'flex', justifyContent: 'space-between', alignItems: 'center', 
                      padding: '1rem', background: 'rgba(255,255,255,0.03)', borderRadius: '12px',
                      borderLeft: `4px solid ${isSender ? 'var(--danger)' : 'var(--success)'}`
                    }}>
                      <div>
                        <div style={{ fontWeight: 600, marginBottom: '0.25rem' }}>
                          {isSender ? `Transfer to ${tx.destinationAccount?.accountNumber}` : `Received from ${tx.sourceAccount ? tx.sourceAccount.accountNumber : 'System'}`}
                        </div>
                        <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                          {new Date(tx.timestamp).toLocaleString()} • {tx.status}
                        </div>
                      </div>
                      <div style={{ fontWeight: 700, fontSize: '1.1rem', color: isSender ? 'var(--text-primary)' : 'var(--success)' }}>
                        {isSender ? '-' : '+'}${tx.amount.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Sidebar: Live Monitoring */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
          <div className="glass-panel card" style={{ position: 'sticky', top: '100px' }}>
             <h3 style={{ fontSize: '1.1rem', fontWeight: 600, marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.75rem', color: 'var(--warning)' }}>
              <Bell size={20} /> Live Monitoring
            </h3>
            <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '1rem' }}>
              Real-time global transaction stream
            </p>
            
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              {liveNotifications.length === 0 ? (
                <div style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', fontStyle: 'italic' }}>Listening for events...</div>
              ) : (
                liveNotifications.map((notif, idx) => (
                  <div key={idx} className="animate-fade-in" style={{ 
                    padding: '0.75rem', background: 'rgba(245, 158, 11, 0.1)', borderRadius: '8px',
                    border: '1px solid rgba(245, 158, 11, 0.2)', fontSize: '0.85rem'
                  }}>
                    <div style={{ fontWeight: 600, marginBottom: '0.25rem', color: 'var(--warning)' }}>New Transaction!</div>
                    <div style={{ color: 'var(--text-secondary)' }}>
                      ${notif.amount} sent to {notif.destinationAccount?.accountNumber}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
