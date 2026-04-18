import { useState, useEffect } from 'react';
import { Moon, Sun, History, Zap, Menu, X, Users } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

const CLIENTS = [
  { id: 1, name: 'مصلح ساق الله' },
  { id: 2, name: 'محمد الشوا' },
  { id: 3, name: 'انعام الوحيدي' },
  { id: 4, name: ' محمد الطباع' }
];

function App() {
  const [isDarkMode, setIsDarkMode] = useState(false);
  const [activeClient, setActiveClient] = useState(1);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  
  const [prevReadingDate, setPrevReadingDate] = useState('');
  const [currReadingDate, setCurrReadingDate] = useState('');
  const [prevReading, setPrevReading] = useState('');
  const [currReading, setCurrReading] = useState('');
  const [price, setPrice] = useState('0.5'); // default suggested price
  const [result, setResult] = useState<{ consumption: number; cost: number } | null>(null);
  const [error, setError] = useState('');
  const [history, setHistory] = useState<{ date: string; prevDate?: string; currDate?: string; prev?: number; curr?: number; price?: number; consumption: number; cost: number }[]>([]);

  // Toggle theme
  useEffect(() => {
    if (isDarkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [isDarkMode]);

  // Load history per client on activeClient change
  useEffect(() => {
    let loadedHistory = [];
    const saved = localStorage.getItem(`meterx-history-${activeClient}`);
    if (saved) {
      try {
        loadedHistory = JSON.parse(saved);
        setHistory(loadedHistory);
      } catch (e) {
        setHistory([]);
      }
    } else {
      setHistory([]);
    }
    
    // Reset reading states when switching client, but keep the price intact
    setCurrReadingDate('');
    setCurrReading('');
    setResult(null);
    setError('');

    // Pre-fill previous reading with the last known "current" reading, if available
    if (loadedHistory.length > 0 && loadedHistory[0]) {
      const lastRecord = loadedHistory[0];
      setPrevReadingDate(lastRecord.currDate || lastRecord.date || '');
      setPrevReading(lastRecord.curr !== undefined ? lastRecord.curr.toString() : '');
    } else {
      setPrevReadingDate('');
      setPrevReading('');
    }
  }, [activeClient]);

  const handleCalculate = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setResult(null);

    const prev = parseFloat(prevReading);
    const curr = parseFloat(currReading);
    const p = parseFloat(price);

    if (isNaN(prev) || isNaN(curr) || isNaN(p)) {
      setError('يرجى تعبئة جميع الحقول بأرقام صحيحة');
      return;
    }

    if (prev < 0 || curr < 0 || p <= 0) {
      setError('لا يمكن أن تكون القيم سالبة');
      return;
    }

    if (curr < prev) {
      setError('القراءة الحالية يجب أن تكون أكبر من أو تساوي القراءة السابقة');
      return;
    }

    const consumption = curr - prev;
    const cost = consumption * p;

    setResult({ consumption, cost });

    // Save to history
    const newHistory = [{
      date: new Date().toLocaleDateString('ar-EG'),
      prevDate: prevReadingDate,
      currDate: currReadingDate,
      prev,
      curr,
      price: p,
      consumption,
      cost
    }, ...history].slice(0, 50); // Keep last 50
    
    setHistory(newHistory);
    localStorage.setItem(`meterx-history-${activeClient}`, JSON.stringify(newHistory));

    // Shift current reading to previous, and clear current boxes
    setPrevReading(currReading);
    setPrevReadingDate(currReadingDate);
    setCurrReading('');
    setCurrReadingDate('');
  };

  return (
    <div dir="rtl" className="dashboard-layout">
      {/* Mobile Overlay */}
      {isSidebarOpen && (
        <div className="sidebar-overlay" onClick={() => setIsSidebarOpen(false)} />
      )}

      {/* Sidebar */}
      <aside className={`app-sidebar ${isSidebarOpen ? 'open' : ''}`}>
        <div className="sidebar-header">
          <Zap className="logo-icon" />
          <h1 className="logo-text">MeterX</h1>
          <button className="close-sidebar lg-hidden" onClick={() => setIsSidebarOpen(false)}>
            <X />
          </button>
        </div>
        
        <div className="sidebar-label">العملاء</div>
        <nav className="sidebar-nav">
          {CLIENTS.map((client) => (
            <button
              key={client.id}
              className={`sidebar-item ${activeClient === client.id ? 'active' : ''}`}
              onClick={() => {
                setActiveClient(client.id);
                setIsSidebarOpen(false);
              }}
            >
              <Users className="sidebar-icon" />
              {client.name}
            </button>
          ))}
        </nav>
      </aside>

      {/* Main Content Area */}
      <div className="app-content">
        <header className="app-header">
          <div className="header-left">
            <button className="menu-toggle" onClick={() => setIsSidebarOpen(true)}>
              <Menu />
            </button>
            <div className="header-title">
              {CLIENTS.find(c => c.id === activeClient)?.name}
            </div>
          </div>

          <button
            onClick={() => setIsDarkMode(!isDarkMode)}
            className="theme-toggle"
            aria-label="Toggle theme"
          >
            {isDarkMode ? <Sun /> : <Moon />}
          </button>
        </header>

        <main className="app-main">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            key={`form-${activeClient}`} // Forces animation on client switch
            className="calc-card"
          >
            <h2 className="card-title">حاسبة فاتورة الكهرباء</h2>
            
            <form onSubmit={handleCalculate} className="calc-form">
              <div className="input-row">
                <div className="input-group">
                  <label className="input-label">القراءة السابقة</label>
                  <input
                    type="number"
                    value={prevReading}
                    onChange={(e) => setPrevReading(e.target.value)}
                    className="calc-input"
                    placeholder="مثال: 12050"
                    required
                  />
                </div>
                <div className="input-group">
                  <label className="input-label">تاريخ القراءة السابقة</label>
                  <input
                    type="date"
                    value={prevReadingDate}
                    onChange={(e) => setPrevReadingDate(e.target.value)}
                    className="calc-input"
                    required
                  />
                </div>
              </div>
              
              <div className="input-row">
                <div className="input-group">
                  <label className="input-label">القراءة الحالية</label>
                  <input
                    type="number"
                    value={currReading}
                    onChange={(e) => setCurrReading(e.target.value)}
                    className="calc-input"
                    placeholder="مثال: 12200"
                    required
                  />
                </div>
                <div className="input-group">
                  <label className="input-label">تاريخ القراءة الحالية</label>
                  <input
                    type="date"
                    value={currReadingDate}
                    onChange={(e) => setCurrReadingDate(e.target.value)}
                    className="calc-input"
                    required
                  />
                </div>
              </div>

              <div className="input-group">
                <label className="input-label">سعر الكيلو (شيكل)</label>
                <input
                  type="number"
                  step="0.01"
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  className="calc-input"
                  placeholder="مثال: 0.50"
                  required
                />
              </div>

              <AnimatePresence>
                {error && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    className="error-message"
                  >
                    <div className="error-text">{error}</div>
                  </motion.div>
                )}
              </AnimatePresence>

              <button
                type="submit"
                className="btn-primary"
              >
                احسب الفاتورة
              </button>
            </form>

            <AnimatePresence>
              {result && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  className="result-section"
                >
                  <div className="result-grid">
                    <div className="result-box result-consumption">
                      <div className="result-label">الاستهلاك</div>
                      <div className="result-value">
                        {result.consumption} <span className="result-unit">ك.و.س</span>
                      </div>
                    </div>
                    <div className="result-box result-cost">
                      <div className="result-label">التكلفة الإجمالية</div>
                      <div className="result-value">
                        <span className="currency">₪</span> {result.cost.toFixed(2)}
                      </div>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>

          {history.length > 0 && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="history-section"
            >
              <div className="history-header">
                <History className="history-icon" />
                <h3 className="history-title">السجل السابق ({CLIENTS.find(c => c.id === activeClient)?.name})</h3>
              </div>
              <div className="table-responsive">
                <table className="history-table">
                  <thead>
                    <tr>
                      <th>تاريخ القراءة السابقة</th>
                      <th>السابقة</th>
                      <th>تاريخ القراءة الحالية</th>
                      <th>الحالية</th>
                      <th>الاستهلاك</th>
                      <th>السعر</th>
                      <th>الإجمالي</th>
                    </tr>
                  </thead>
                  <tbody>
                    {history.map((item, index) => (
                      <tr key={index}>
                        <td>{item.prevDate || item.date}</td>
                        <td>{item.prev !== undefined ? item.prev : '-'}</td>
                        <td>{item.currDate || item.date}</td>
                        <td>{item.curr !== undefined ? item.curr : '-'}</td>
                        <td className="metric">{item.consumption}</td>
                        <td>{item.price !== undefined ? item.price : '-'}</td>
                        <td className="metric cost">₪ {item.cost.toFixed(2)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </motion.div>
          )}
        </main>
      </div>
    </div>
  );
}

export default App;
