import { Cpu, Play, Plus, Save, Settings, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useApi } from '../context/ApiContext';

const MainArea = ({ selection }) => {
  if (!selection || !selection.id) {
    return (
      <div className="flex-center" style={{ flex: 1, flexDirection: 'column', color: 'var(--text-secondary)' }}>
        <Settings size={48} style={{ opacity: 0.2, marginBottom: '1rem' }} />
        <p>Select an item to get started</p>
      </div>
    );
  }
  
  if (selection.type === 'util') {
      return <UtilDetails key={selection.id} utilId={selection.id} />;
  }

  if (selection.type === 'model') {
      return <ModelDetails key={selection.id} modelId={selection.id} />;
  }

  if (selection.type === 'db') {
      return <DbDetails key={selection.id} dbId={selection.id} />;
  }

  return <ApiDetails key={selection.id} apiId={selection.id} />;
};

const KeyValueEditor = ({ items, onChange, title }) => {
    // items: { [key]: value } or Array? Let's use Object for storage but Array for editing to handle focus
    // actually storage in ApiContext is easier as Object? or Array of objects?
    // User plan said: Array of { key, value }
    // Let's assume input `items` is object, we convert to array for editing
    
    const entries = Object.entries(items || {});
    if (entries.length === 0) entries.push(['', '']);

    const handleChange = (index, field, value) => {
        const newEntries = [...entries];
        newEntries[index][field === 'key' ? 0 : 1] = value;
        
        // Convert back to object
        const newItems = {};
        newEntries.forEach(([k, v]) => {
            if (k) newItems[k] = v;
        });
        onChange(newItems);
    };

    const handleAdd = () => {
         // This is tricky with Object-based storage if we want empty rows.
         // Let's stick to the parent component managing state or just simple "add row" logic
         // For a simple key-value editor, let's just use a textarea for JSON or a simple list
         // Let's try a simple list of inputs
    };
    
    // Simpler approach: Just render inputs and have an "Add" button
    const [rows, setRows] = useState(() => {
        const initial = Object.entries(items || {}).map(([key, value]) => ({ key, value, id: Math.random() }));
        return initial.length ? initial : [{ key: '', value: '', id: Math.random() }];
    });
    
    useEffect(() => {
        // Sync back when rows change
        const check = {};
        rows.forEach(r => { if(r.key) check[r.key] = r.value });
        // Only trigger if different to avoid loop? 
        // actually we should trigger onChange only on user interaction
    }, [rows]);

    const updateRow = (id, field, value) => {
        const newRows = rows.map(r => r.id === id ? { ...r, [field]: value } : r);
        setRows(newRows);
        
        const newItems = {};
        newRows.forEach(r => { if(r.key) newItems[r.key] = r.value });
        onChange(newItems);
    };

    const addRow = () => {
        setRows([...rows, { key: '', value: '', id: Math.random() }]);
    };
    
    const removeRow = (id) => {
        const newRows = rows.filter(r => r.id !== id);
        setRows(newRows);
        
        const newItems = {};
        newRows.forEach(r => { if(r.key) newItems[r.key] = r.value });
        onChange(newItems);
    };

    return (
        <div style={{ marginBottom: '1rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                <label style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-secondary)' }}>{title}</label>
                <button className="btn-ghost" onClick={addRow} style={{ padding: '0.25rem' }}><Plus size={14} /></button>
            </div>
            {rows.map((row) => (
                <div key={row.id} style={{ display: 'flex', gap: '0.5rem', marginBottom: '0.25rem' }}>
                    <input 
                        placeholder="Key"
                        value={row.key} 
                        onChange={e => updateRow(row.id, 'key', e.target.value)}
                        style={{ flex: 1, padding: '0.25rem 0.5rem', background: 'var(--bg-secondary)', border: '1px solid var(--border-color)', color: 'var(--text-primary)', borderRadius: '0.25rem', fontSize: '0.8rem' }}
                    />
                    <input 
                        placeholder="Value"
                        value={row.value}
                        onChange={e => updateRow(row.id, 'value', e.target.value)}
                        style={{ flex: 1, padding: '0.25rem 0.5rem', background: 'var(--bg-secondary)', border: '1px solid var(--border-color)', color: 'var(--text-primary)', borderRadius: '0.25rem', fontSize: '0.8rem' }}
                    />
                    <button className="btn-ghost" onClick={() => removeRow(row.id)} style={{ color: 'var(--error)' }}><Trash2 size={14} /></button>
                </div>
            ))}
        </div>
    );
};

const LogExplorer = ({ contextId }) => {
    const { runSql } = useApi();
    const [query, setQuery] = useState(`SELECT * FROM sys_logs WHERE sourceId = '${contextId}'`);
    const [logs, setLogs] = useState([]);
    const [autoRefresh, setAutoRefresh] = useState(true);

    const fetchLogs = () => {
        const res = runSql(query);
        if (Array.isArray(res)) {
            setLogs(res);
        } else {
            console.error("Log query failed", res);
            setLogs([]);
        }
    };

    useEffect(() => {
        fetchLogs();
        if (autoRefresh) {
            const interval = setInterval(fetchLogs, 2000);
            return () => clearInterval(interval);
        }
    }, [query, autoRefresh]);

    const handleFilter = (type) => {
        if (type === 'error') {
            setQuery(`SELECT * FROM sys_logs WHERE sourceId = '${contextId}' AND level = 'error'`);
        } else if (type === 'all') {
             setQuery(`SELECT * FROM sys_logs WHERE sourceId = '${contextId}'`);
        }
    };

    return (
        <div style={{ display: 'flex', flexDirection: 'column', height: '100%', gap: '0.5rem' }}>
            <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                <input 
                    type="text" 
                    value={query} 
                    onChange={(e) => setQuery(e.target.value)} 
                    style={{ flex: 1, padding: '0.5rem', fontFamily: 'monospace', fontSize: '0.8rem', backgroundColor: '#000', color: '#0f0', border: '1px solid var(--border-color)', borderRadius: '0.25rem' }} 
                />
                <button className="btn-ghost" onClick={fetchLogs}><Play size={14}/></button>
            </div>
            <div style={{ display: 'flex', gap: '0.5rem' }}>
                <span style={{ fontSize: '0.75rem', fontWeight: 600, alignSelf: 'center', color: 'var(--text-secondary)' }}>FILTERS:</span>
                <button className="badge" onClick={() => handleFilter('all')} style={{ cursor: 'pointer' }}>ALL</button>
                <button className="badge badge-delete" onClick={() => handleFilter('error')} style={{ cursor: 'pointer' }}>ERRORS</button>
                <div style={{ flex: 1 }}></div>
                <label style={{ fontSize: '0.75rem', display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                    <input type="checkbox" checked={autoRefresh} onChange={e => setAutoRefresh(e.target.checked)} /> Auto-Refresh
                </label>
            </div>
            <div style={{ flex: 1, overflow: 'auto', border: '1px solid var(--border-color)', borderRadius: '0.25rem', backgroundColor: '#111' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.8rem', fontFamily: 'monospace' }}>
                    <thead style={{ position: 'sticky', top: 0, backgroundColor: '#222' }}>
                        <tr>
                            <th style={{ padding: '0.5rem', textAlign: 'left' }}>Time</th>
                            <th style={{ padding: '0.5rem', textAlign: 'left' }}>Level</th>
                            <th style={{ padding: '0.5rem', textAlign: 'left' }}>Message</th>
                            <th style={{ padding: '0.5rem', textAlign: 'left' }}>Details</th>
                        </tr>
                    </thead>
                    <tbody>
                        {logs.map((log, i) => (
                            <tr key={i} style={{ borderBottom: '1px solid #333' }}>
                                <td style={{ padding: '0.5rem', color: '#888', whiteSpace: 'nowrap' }}>{new Date(log.timestamp).toLocaleTimeString()}</td>
                                <td style={{ padding: '0.5rem' }}>
                                    <span style={{ 
                                        color: log.level === 'error' ? '#ef4444' : log.level === 'success' ? '#10b981' : '#3b82f6',
                                        fontWeight: 'bold', textTransform: 'uppercase', fontSize: '0.7rem'
                                    }}>{log.level}</span>
                                </td>
                                <td style={{ padding: '0.5rem', color: '#eee' }}>{log.message}</td>
                                <td style={{ padding: '0.5rem', color: '#aaa', maxWidth: '300px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                    {log.details ? JSON.stringify(log.details) : '-'}
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
                {logs.length === 0 && <div style={{ padding: '2rem', textAlign: 'center', color: '#555' }}>No logs found</div>}
            </div>
        </div>
    );
};

const WsTestPanel = ({ api, logs, setLogs }) => {
    const { executeWebSocketEvent } = useApi();
    const [isConnected, setIsConnected] = useState(false);
    const [msg, setMsg] = useState('');

    const handleConnect = async () => {
        setIsConnected(true);
        setLogs(prev => [...prev, { dir: 'sys', msg: 'Connecting...', time: new Date() }]);
        const res = await executeWebSocketEvent(api.id, 'connect');
        if (res.messages) {
            res.messages.forEach(m => setLogs(prev => [...prev, { dir: 'in', msg: m, time: new Date() }]));
        }
    };

    const handleDisconnect = async () => {
        const res = await executeWebSocketEvent(api.id, 'disconnect');
        setIsConnected(false);
        setLogs(prev => [...prev, { dir: 'sys', msg: 'Disconnected', time: new Date() }]);
    };

    const handleSend = async () => {
        if (!msg) return;
        setLogs(prev => [...prev, { dir: 'out', msg, time: new Date() }]);
        
        const res = await executeWebSocketEvent(api.id, 'message', msg);
        if (res.messages) {
            res.messages.forEach(m => setLogs(prev => [...prev, { dir: 'in', msg: m, time: new Date() }]));
        }
        setMsg('');
    };

    return (
        <div style={{ display: 'flex', flexDirection: 'column', height: '100%', gap: '1rem' }}>
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                  {isConnected ? (
                      <button className="btn-ghost" style={{color: 'var(--error)'}} onClick={handleDisconnect}>Disconnect</button>
                  ) : (
                      <button className="btn-primary" onClick={handleConnect}>Connect Client</button>
                  )}
              </div>
              <div style={{ flex: 1, border: '1px solid var(--border-color)', borderRadius: '0.375rem', backgroundColor: '#000', color: '#0f0', padding: '0.5rem', fontFamily: 'monospace', fontSize: '0.875rem', overflowY: 'auto' }}>
                  {logs.map((l, i) => (
                      <div key={i}>
                          <span style={{ color: '#666' }}>[{l.time.toLocaleTimeString()}]</span> 
                          <span style={{ color: l.dir === 'in' ? '#0f0' : l.dir === 'out' ? '#f0f' : '#fbbf24', margin: '0 0.5rem' }}>
                              {l.dir === 'in' ? '<<' : l.dir === 'out' ? '>>' : '--'}
                          </span>
                          {l.msg}
                      </div>
                  ))}
              </div>
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                  <input 
                    type="text" 
                    value={msg} 
                    onChange={(e) => setMsg(e.target.value)} 
                    onKeyDown={(e) => e.key === 'Enter' && handleSend()} 
                    placeholder="Message..." 
                    disabled={!isConnected} 
                    style={{ flex: 1, padding: '0.5rem 1rem', borderRadius: '0.375rem', border: '1px solid var(--border-color)', backgroundColor: 'var(--bg-secondary)', color: 'var(--text-primary)' }} 
                  />
                  <button className="btn-primary" onClick={handleSend} disabled={!isConnected}>Send</button>
              </div>
        </div>
    );
};

const DbDetails = ({ dbId }) => {
    const { databases, saveDatabase, deleteDatabase, executeDbServiceMethod, logs, dbData, runSql } = useApi();
    const [db, setDb] = useState(null);
    const [isDirty, setIsDirty] = useState(false);
    const [activeTab, setActiveTab] = useState('explorer'); // explorer | logic | test | logs | settings
    const [testMethod, setTestMethod] = useState('');
    const [testArgs, setTestArgs] = useState('[]');
    const [response, setResponse] = useState(null);
    const [loading, setLoading] = useState(false);
    
    // Explorer State
    const [sqlQuery, setSqlQuery] = useState('SELECT * FROM users');
    const [queryResult, setQueryResult] = useState(null);
    const [queryError, setQueryError] = useState(null);

    useEffect(() => {
        const found = (databases || []).find(d => d.id === dbId);
        if (found) setDb(found);
    }, [databases, dbId]);

    const handleChange = (field, value) => {
        setDb(prev => ({ ...prev, [field]: value }));
        setIsDirty(true);
    };
    
    const handleConfigChange = (field, value) => {
        setDb(prev => ({ ...prev, config: { ...(prev.config || {}), [field]: value } }));
        setIsDirty(true);
    };

    const handleSave = () => {
        saveDatabase(db);
        setIsDirty(false);
    };

    const handleTest = async () => {
        try {
            const args = JSON.parse(testArgs);
            if (!Array.isArray(args)) throw new Error("Arguments must be an array");
            setLoading(true);
            const res = await executeDbServiceMethod(db.id, testMethod, args);
            setResponse(res);
        } catch (e) {
            setResponse({ error: e.message });
        } finally {
            setLoading(false);
        }
    };
    
    // Run SQL (Postgres/MySQL mode) or Shell (Mongo)
    const handleRunQuery = () => {
        setQueryError(null);
        setQueryResult(null);
        
        // Mock DB = SQL Engine
        if (db.type === 'mock' || db.type === 'postgres' || db.type === 'mysql') {
            const res = runSql(sqlQuery);
            if (res.error) {
                setQueryError(res.error);
            } else {
                setQueryResult(res);
            }
        } else {
            setQueryError("Query engine not implemented for this type yet.");
        }
    };

    if (!db) return <div>Loading...</div>;

    const collections = Object.keys(dbData || {});

    // Helper to get columns from result
    const getColumns = (data) => {
        if (Array.isArray(data) && data.length > 0) {
            return Object.keys(data[0]);
        }
        return [];
    };

    return (
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden' }}>
            {/* Header */}
            <div style={{ padding: '1rem', borderBottom: '1px solid var(--border-color)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div style={{ flex: 1 }}>
                    <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '0.5rem' }}>
                        <span className="badge" style={{ backgroundColor: 'var(--bg-tertiary)' }}>DATABASE</span>
                        <span className="badge" style={{ backgroundColor: 'var(--accent-color)', color: 'white' }}>{db.type?.toUpperCase() || 'MOCK'}</span>
                    </div>
                    <input 
                        type="text" 
                        value={db.name} 
                        onChange={(e) => handleChange('name', e.target.value)}
                        style={{ background: 'transparent', border: 'none', fontSize: '1.25rem', fontWeight: 'bold', width: '100%', padding: 0 }} 
                    />
                </div>
                <div style={{ display: 'flex', gap: '0.5rem' }}>
                     {/* Show Config Summary snippet if relevant */}
                     {(db.type !== 'mock') && (
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginRight: '1rem', textAlign: 'right' }}>
                            <div>{db.config?.host || 'localhost'}:{db.config?.port}</div>
                            <div>{db.config?.user}</div>
                        </div>
                     )}
                    <button className="btn-primary" onClick={handleSave} disabled={!isDirty} style={{ opacity: isDirty ? 1 : 0.5 }}>
                        <Save size={16} style={{ marginRight: '0.25rem' }} /> Save
                    </button>
                    <button className="btn-ghost" style={{ color: 'var(--error)' }} onClick={() => deleteDatabase(db.id)}>
                        <Trash2 size={18} />
                    </button>
                </div>
            </div>

            {/* Tabs */}
            <div style={{ borderBottom: '1px solid var(--border-color)', padding: '0 1rem', display: 'flex', gap: '1rem' }}>
                {['explorer', 'logic', 'test', 'logs', 'settings'].map(tab => (
                <button
                    key={tab}
                    onClick={() => setActiveTab(tab)}
                    style={{ 
                    padding: '0.75rem 0', 
                    borderBottom: activeTab === tab ? '2px solid var(--accent-color)' : '2px solid transparent',
                    color: activeTab === tab ? 'var(--accent-color)' : 'var(--text-secondary)',
                    textTransform: 'capitalize',
                    fontWeight: 500
                    }}
                >
                    {tab}
                </button>
                ))}
            </div>
            
            <div style={{ flex: 1, overflowY: 'auto' }}>
                 {/* EXPLORER TAB (pgAdmin style) */}
                 {activeTab === 'explorer' && (
                    <div style={{ display: 'flex', height: '100%' }}>
                        {/* Sidebar: Schema */}
                        <div style={{ width: '220px', borderRight: '1px solid var(--border-color)', overflowY: 'auto', backgroundColor: 'var(--bg-secondary)' }}>
                            <div style={{ padding: '0.75rem', fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-secondary)' }}>SCHEMAS / TABLES</div>
                            {collections.length === 0 && <div style={{ padding: '0 0.75rem', fontSize: '0.8rem', color: 'var(--text-secondary)' }}>No tables</div>}
                            {collections.map(c => (
                                <div 
                                    key={c}
                                    style={{ padding: '0.5rem 0.75rem', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.9rem' }}
                                    className="hover-bg"
                                    onClick={() => setSqlQuery(`SELECT * FROM ${c}`)}
                                >
                                    <span style={{opacity: 0.5}}>📄</span> {c}
                                </div>
                            ))}
                        </div>
                        
                        {/* Main: Query & Grid */}
                        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden' }}>
                            {/* Top: Query Editor */}
                            <div style={{ height: '40%', borderBottom: '1px solid var(--border-color)', display: 'flex', flexDirection: 'column' }}>
                                <div style={{ padding: '0.5rem', borderBottom: '1px solid var(--border-color)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', backgroundColor: 'var(--bg-secondary)' }}>
                                    <span style={{ fontWeight: 600, fontSize: '0.8rem' }}>QUERY EDITOR (SQL)</span>
                                    <button className="btn-primary" style={{ padding: '0.25rem 0.75rem', fontSize: '0.8rem' }} onClick={handleRunQuery}>
                                        <Play size={14} style={{ marginRight: '0.25rem' }} /> Run
                                    </button>
                                </div>
                                <textarea
                                    value={sqlQuery}
                                    onChange={(e) => setSqlQuery(e.target.value)}
                                    placeholder="SELECT * FROM table..."
                                    style={{ flex: 1, padding: '1rem', fontFamily: 'monospace', fontSize: '0.9rem', border: 'none', resize: 'none' }}
                                />
                            </div>
                            
                            {/* Bottom: Results */}
                            <div style={{ flex: 1, overflow: 'auto', padding: '0', display: 'flex', flexDirection: 'column' }}>
                                {queryError && (
                                    <div style={{ padding: '1rem', color: 'var(--error)', backgroundColor: 'rgba(239, 68, 68, 0.1)' }}>
                                        ERROR: {queryError}
                                    </div>
                                )}
                                
                                {queryResult && (
                                    <>
                                        {queryResult.message ? (
                                             <div style={{ padding: '1rem', color: 'var(--success)' }}>
                                                {queryResult.message}
                                                {queryResult.row && <pre>{JSON.stringify(queryResult.row, null, 2)}</pre>}
                                             </div>
                                        ) : (
                                            /* Data Grid */
                                            Array.isArray(queryResult) && (
                                                <div style={{ minWidth: '100%', width: 'fit-content' }}>
                                                    <table style={{ borderCollapse: 'collapse', width: '100%', fontSize: '0.85rem' }}>
                                                        <thead style={{ backgroundColor: 'var(--bg-secondary)', position: 'sticky', top: 0 }}>
                                                            <tr>
                                                                {getColumns(queryResult).map(col => (
                                                                    <th key={col} style={{ padding: '0.5rem 1rem', textAlign: 'left', borderBottom: '1px solid var(--border-color)', whiteSpace: 'nowrap' }}>{col}</th>
                                                                ))}
                                                            </tr>
                                                        </thead>
                                                        <tbody>
                                                            {queryResult.map((row, i) => (
                                                                <tr key={i} style={{ borderBottom: '1px solid var(--border-color)' }}>
                                                                    {getColumns(queryResult).map(col => (
                                                                        <td key={col} style={{ padding: '0.5rem 1rem', whiteSpace: 'nowrap', maxWidth: '300px', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                                                            {typeof row[col] === 'object' ? JSON.stringify(row[col]) : String(row[col])}
                                                                        </td>
                                                                    ))}
                                                                </tr>
                                                            ))}
                                                        </tbody>
                                                    </table>
                                                    {queryResult.length === 0 && <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-secondary)' }}>0 rows returned</div>}
                                                </div>
                                            )
                                        )}
                                    </>
                                )}
                            </div>
                        </div>
                    </div>
                )}
            
                {/* LOGIC TAB */}
                {activeTab === 'logic' && (
                    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', height: '100%', padding: '1rem' }}>
                        <p style={{ marginBottom: '0.5rem', color: 'var(--text-secondary)' }}>
                           ORM Class Definition. 
                           {db.type === 'mock' ? ' Internal Mock engine.' : ` Driver available: ${db.type}Client`}
                        </p>
                        <textarea
                            value={db.code}
                            onChange={(e) => handleChange('code', e.target.value)}
                            style={{ flex: 1, fontFamily: 'monospace', fontSize: '0.875rem', lineHeight: '1.5', padding: '1rem', whiteSpace: 'pre' }}
                        />
                    </div>
                )}

                {/* TEST TAB */}
                {activeTab === 'test' && (
                  <div style={{ display: 'flex', flexDirection: 'column', height: '100%', gap: '1rem', padding: '1rem' }}>
                    <div className="premium-card" style={{ padding: '1rem' }}>
                      <h3>Test ORM Method</h3>
                      <input 
                        type="text" 
                        placeholder="Method Name (e.g. saveUser)"
                        value={testMethod}
                        onChange={(e) => setTestMethod(e.target.value)}
                        style={{ width: '100%', marginBottom: '1rem', padding: '0.5rem', fontFamily: 'monospace' }} 
                      />
                      
                      <h3>Test Arguments</h3>
                      <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem' }}>Enter arguments as a JSON Array, e.g. [{`{"name": "Alice"}`}]</p>
                      <textarea
                        value={testArgs}
                        onChange={(e) => setTestArgs(e.target.value)}
                        style={{ width: '100%', marginTop: '0.5rem', fontFamily: 'monospace' }}
                        rows={3}
                      />
                    </div>
                    <button className="btn-primary" onClick={handleTest} disabled={loading} style={{ alignSelf: 'flex-start' }}>
                      <Play size={16} style={{ marginRight: '0.25rem' }} /> {loading ? 'Running...' : 'Run Method'}
                    </button>
                    {response && (
                      <div className="premium-card" style={{ padding: '1rem', flex: 1, overflow: 'auto' }}>
                         <pre style={{ fontSize: '0.875rem', fontFamily: 'monospace', color: 'var(--text-secondary)' }}>
                          {JSON.stringify(response, null, 2)}
                        </pre>
                      </div>
                    )}
                  </div>
                )}


                {/* LOGS TAB */}
                {activeTab === 'logs' && (
                    <LogExplorer contextId={dbId} />
                )}

                {/* SETTINGS TAB */}
                {activeTab === 'settings' && (
                    <div className="premium-card" style={{ margin: '1rem', padding: '1rem' }}>
                        <div style={{ marginBottom: '1.5rem' }}>
                            <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 600 }}>Database Type</label>
                            <select 
                                value={db.type || 'mock'} 
                                onChange={(e) => handleChange('type', e.target.value)}
                                style={{ width: '100%', padding: '0.75rem', borderRadius: '0.375rem', border: '1px solid var(--border-color)', backgroundColor: 'var(--bg-secondary)', color: 'var(--text-primary)' }}
                            >
                                <option value="mock">Mock DB (Internal / SQL Simulator)</option>
                                <option value="postgres">PostgreSQL</option>
                                <option value="mysql">MySQL</option>
                                <option value="mongo">MongoDB</option>
                                <option value="redis">Redis</option>
                                <option value="cassandra">Cassandra</option>
                            </select>
                        </div>
                        
                        {(db.type !== 'mock') && (
                            <>
                                <div style={{ display: 'flex', gap: '1rem', marginBottom: '1rem' }}>
                                    <div style={{ flex: 3 }}>
                                        <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.875rem' }}>Host</label>
                                        <input type="text" value={db.config?.host || ''} onChange={(e) => handleConfigChange('host', e.target.value)} placeholder="localhost" style={{ width: '100%', padding: '0.5rem' }} />
                                    </div>
                                    <div style={{ flex: 1 }}>
                                        <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.875rem' }}>Port</label>
                                        <input type="text" value={db.config?.port || ''} onChange={(e) => handleConfigChange('port', e.target.value)} placeholder="5432" style={{ width: '100%', padding: '0.5rem' }} />
                                    </div>
                                </div>
                                <div style={{ marginBottom: '1rem' }}>
                                    <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.875rem' }}>Database Name</label>
                                    <input type="text" value={db.config?.dbName || ''} onChange={(e) => handleConfigChange('dbName', e.target.value)} placeholder="my_db" style={{ width: '100%', padding: '0.5rem' }} />
                                </div>
                                <div style={{ display: 'flex', gap: '1rem', marginBottom: '1rem' }}>
                                    <div style={{ flex: 1 }}>
                                        <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.875rem' }}>User</label>
                                        <input type="text" value={db.config?.user || ''} onChange={(e) => handleConfigChange('user', e.target.value)} placeholder="root" style={{ width: '100%', padding: '0.5rem' }} />
                                    </div>
                                    <div style={{ flex: 1 }}>
                                        <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.875rem' }}>Password</label>
                                        <input type="password" value={db.config?.pass || ''} onChange={(e) => handleConfigChange('pass', e.target.value)} placeholder="***" style={{ width: '100%', padding: '0.5rem' }} />
                                    </div>
                                </div>
                                
                                <div className="badge badge-error" style={{ display: 'inline-block', marginTop: '1rem' }}>
                                    NOTE: Direct connection to {db.type} from browser is limited. This configuration will be used when we simulate the connection or use a proxy.
                                </div>
                            </>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
};

const UtilDetails = ({ utilId }) => {
    const { utils, saveUtil, deleteUtil, executeUtil, logs } = useApi();
    const [util, setUtil] = useState(null);
    const [isDirty, setIsDirty] = useState(false);
    const [activeTab, setActiveTab] = useState('code');
    const [testArgs, setTestArgs] = useState('[]');
    const [response, setResponse] = useState(null);
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        const found = (utils || []).find(u => u.id === utilId);
        if (found) setUtil(found);
    }, [utils, utilId]);

    const handleChange = (field, value) => {
        setUtil(prev => ({ ...prev, [field]: value }));
        setIsDirty(true);
    };

    const handleSave = () => {
        saveUtil(util);
        setIsDirty(false);
    };

    const handleTest = async () => {
        try {
            const args = JSON.parse(testArgs);
            if (!Array.isArray(args)) throw new Error("Arguments must be an array");
            setLoading(true);
            const res = await executeUtil(util.id, args);
            setResponse(res);
        } catch (e) {
            setResponse({ error: e.message });
        } finally {
            setLoading(false);
        }
    };

    if (!util) return <div>Loading...</div>;

    return (
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden' }}>
            {/* Header */}
            <div style={{ padding: '1rem', borderBottom: '1px solid var(--border-color)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div style={{ flex: 1 }}>
                    <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '0.5rem' }}>
                        <span className="badge" style={{ backgroundColor: 'var(--bg-tertiary)' }}>UTIL</span>
                    </div>
                    <input 
                        type="text" 
                        value={util.name} 
                        onChange={(e) => handleChange('name', e.target.value)}
                        style={{ background: 'transparent', border: 'none', fontSize: '1.25rem', fontWeight: 'bold', width: '100%', padding: 0 }} 
                    />
                </div>
                <div style={{ display: 'flex', gap: '0.5rem' }}>
                    <button className="btn-primary" onClick={handleSave} disabled={!isDirty} style={{ opacity: isDirty ? 1 : 0.5 }}>
                        <Save size={16} style={{ marginRight: '0.25rem' }} /> Save
                    </button>
                    <button className="btn-ghost" style={{ color: 'var(--error)' }} onClick={() => deleteUtil(util.id)}>
                        <Trash2 size={18} />
                    </button>
                </div>
            </div>

            {/* Tabs */}
            <div style={{ borderBottom: '1px solid var(--border-color)', padding: '0 1rem', display: 'flex', gap: '1rem' }}>
                {['code', 'test', 'logs'].map(tab => (
                <button
                    key={tab}
                    onClick={() => setActiveTab(tab)}
                    style={{ 
                    padding: '0.75rem 0', 
                    borderBottom: activeTab === tab ? '2px solid var(--accent-color)' : '2px solid transparent',
                    color: activeTab === tab ? 'var(--accent-color)' : 'var(--text-secondary)',
                    textTransform: 'capitalize',
                    fontWeight: 500
                    }}
                >
                    {tab}
                </button>
                ))}
            </div>
            
            <div style={{ flex: 1, overflowY: 'auto', padding: '1rem' }}>
                {activeTab === 'code' && (
                    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', height: '100%' }}>
                        <p style={{ marginBottom: '0.5rem', color: 'var(--text-secondary)' }}>Utility Function (must return a function)</p>
                        <textarea
                            value={util.code}
                            onChange={(e) => handleChange('code', e.target.value)}
                            style={{ flex: 1, fontFamily: 'monospace', fontSize: '0.875rem', lineHeight: '1.5', padding: '1rem', whiteSpace: 'pre' }}
                        />
                    </div>
                )}

                {activeTab === 'test' && (
                  <div style={{ display: 'flex', flexDirection: 'column', height: '100%', gap: '1rem' }}>
                    <div className="premium-card" style={{ padding: '1rem' }}>
                      <h3>Test Arguments</h3>
                      <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem' }}>Enter arguments as a JSON Array, e.g. ["arg1", 123]</p>
                      <textarea
                        value={testArgs}
                        onChange={(e) => setTestArgs(e.target.value)}
                        style={{ width: '100%', marginTop: '0.5rem', fontFamily: 'monospace' }}
                        rows={3}
                      />
                    </div>
                    <button className="btn-primary" onClick={handleTest} disabled={loading} style={{ alignSelf: 'flex-start' }}>
                      <Play size={16} style={{ marginRight: '0.25rem' }} /> {loading ? 'Running...' : 'Run Utility'}
                    </button>
                    {response && (
                      <div className="premium-card" style={{ padding: '1rem', flex: 1, overflow: 'auto' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                           <h4>Response</h4>
                           <span className={`badge ${response.error ? 'badge-delete' : 'badge-post'}`}>
                             {response.error ? 'ERR' : 'OK'}
                           </span>
                        </div>
                        <pre style={{ fontSize: '0.875rem', fontFamily: 'monospace', color: 'var(--text-secondary)' }}>
                          {JSON.stringify(response, null, 2)}
                        </pre>
                      </div>
                    )}
                  </div>
                )}

                {activeTab === 'logs' && (
                  <LogExplorer contextId={util.id} />
                )}
            </div>
        </div>
    );
};

const ModelDetails = ({ modelId }) => {
    const { models, saveModel, deleteModel } = useApi();
    const [model, setModel] = useState(null);
    const [isDirty, setIsDirty] = useState(false);

    useEffect(() => {
        const found = (models || []).find(m => m.id === modelId);
        if (found) setModel(found);
    }, [models, modelId]);

    const handleChange = (field, value) => {
        setModel(prev => ({ ...prev, [field]: value }));
        setIsDirty(true);
    };

    const handleSave = () => {
        saveModel(model);
        setIsDirty(false);
    };

    if (!model) return <div>Loading...</div>;

    return (
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden' }}>
            <div style={{ padding: '1rem', borderBottom: '1px solid var(--border-color)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div style={{ flex: 1 }}>
                    <input 
                        type="text" 
                        value={model.name} 
                        onChange={(e) => handleChange('name', e.target.value)}
                        style={{ background: 'transparent', border: 'none', fontSize: '1.25rem', fontWeight: 'bold', width: '100%', padding: 0 }} 
                    />
                </div>
                <div style={{ display: 'flex', gap: '0.5rem' }}>
                    <button className="btn-primary" onClick={handleSave} disabled={!isDirty} style={{ opacity: isDirty ? 1 : 0.5 }}>
                        <Save size={16} style={{ marginRight: '0.25rem' }} /> Save
                    </button>
                    <button className="btn-ghost" style={{ color: 'var(--error)' }} onClick={() => deleteModel(model.id)}>
                        <Trash2 size={18} />
                    </button>
                </div>
            </div>
            
            <div style={{ flex: 1, padding: '1rem', display: 'flex', flexDirection: 'column' }}>
                <p style={{ marginBottom: '0.5rem', color: 'var(--text-secondary)' }}>Model Definition (return a Class or Object)</p>
                <textarea
                    value={model.code}
                    onChange={(e) => handleChange('code', e.target.value)}
                    style={{ flex: 1, fontFamily: 'monospace', fontSize: '0.875rem', lineHeight: '1.5', padding: '1rem', whiteSpace: 'pre' }}
                />
            </div>
        </div>
    );
};

const ApiDetails = ({ apiId }) => {
  const { apis, saveApi, deleteApi, executeApi, logs } = useApi();
  const [api, setApi] = useState(null);
  const [isDirty, setIsDirty] = useState(false);
  const [activeTab, setActiveTab] = useState('code');
  const [response, setResponse] = useState(null);
  const [loading, setLoading] = useState(false);
  
  // WS specific state
  const [wsStatus, setWsStatus] = useState('disconnected');
  const [wsLogs, setWsLogs] = useState([]);
  const [wsMessage, setWsMessage] = useState('');

  useEffect(() => {
    const found = (apis || []).find(a => a.id === apiId);
    if (found) setApi(found);
  }, [apis, apiId]);

  const handleChange = (field, value) => {
    setApi(prev => ({ ...prev, [field]: value }));
    setIsDirty(true);
  };

  const handleSave = () => {
    saveApi(api);
    setIsDirty(false);
  };

  const handleRun = async () => {
    setLoading(true);
    setResponse(null);
    try {
        const res = await executeApi(api.id, { headers: runHeaders, params: runParams, body: runBody });
        setResponse(res);
    } catch (e) {
        setResponse({ error: e.message });
    } finally {
        setLoading(false);
    }
  };
  
  // Local state for run-time overrides
  const [runHeaders, setRunHeaders] = useState({});
  const [runParams, setRunParams] = useState({});
  const [runBody, setRunBody] = useState('');

  useEffect(() => {
    // Initialize run params from defaults
    if (api && api.params) setRunParams(api.params);
    if (api && api.headers) setRunHeaders(api.headers);
    if (api && api.body) setRunBody(api.body);
  }, [api]);
  
  const handleWsConnect = () => {
      setWsStatus('connected');
      setWsLogs(prev => [...prev, { dir: 'in', msg: 'Connected to ' + api.path, time: new Date() }]);
  };
  
  const handleWsDisconnect = () => {
      setWsStatus('disconnected');
      setWsLogs(prev => [...prev, { dir: 'in', msg: 'Disconnected', time: new Date() }]);
  };
  
  const handleWsSend = () => {
      if (!wsMessage) return;
      setWsLogs(prev => [...prev, { dir: 'out', msg: wsMessage, time: new Date() }]);
      setTimeout(() => {
          setWsLogs(prev => [...prev, { dir: 'in', msg: `Echo: ${wsMessage}`, time: new Date() }]);
      }, 500);
      setWsMessage('');
  };

  if (!api) return <div>Loading...</div>;
  
  const protocol = api.protocol || 'http';

  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden' }}>
      <div style={{ padding: '1rem', borderBottom: '1px solid var(--border-color)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ flex: 1, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <div style={{ padding: '0.25rem 0.5rem', borderRadius: '0.25rem', backgroundColor: 'var(--bg-tertiary)', fontSize: '0.75rem', fontWeight: 700, textTransform: 'uppercase', color: 'var(--accent-color)' }}>
              {protocol}
          </div>
          <input type="text" value={api.name} onChange={(e) => handleChange('name', e.target.value)} style={{ background: 'transparent', border: 'none', fontSize: '1.25rem', fontWeight: 'bold', width: '100%', padding: 0 }} />
        </div>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button className="btn-primary" onClick={handleSave} disabled={!isDirty} style={{ opacity: isDirty ? 1 : 0.5 }}>
            <Save size={16} style={{ marginRight: '0.25rem' }} /> Save
          </button>
          <button className="btn-ghost" style={{ color: 'var(--error)' }} onClick={() => deleteApi(api.id)}>
            <Trash2 size={18} />
          </button>
        </div>
      </div>

      {protocol === 'http' && (
          <>
            <div style={{ padding: '1rem', display: 'flex', gap: '0.5rem' }}>
                <select value={api.method} onChange={(e) => handleChange('method', e.target.value)} style={{ padding: '0.5rem', borderRadius: '0.375rem', border: '1px solid var(--border-color)', backgroundColor: 'var(--bg-secondary)', color: 'var(--text-primary)', fontWeight: 600 }}>
                    {['GET', 'POST', 'PUT', 'DELETE', 'PATCH'].map(m => <option key={m} value={m}>{m}</option>)}
                </select>
                <input type="text" value={api.path} onChange={(e) => handleChange('path', e.target.value)} style={{ flex: 1, padding: '0.5rem 1rem', borderRadius: '0.375rem', border: '1px solid var(--border-color)', backgroundColor: 'var(--bg-secondary)', color: 'var(--text-primary)' }} />
                <button className="btn-primary" onClick={handleRun} disabled={loading}><Play size={16} /></button>
            </div>
            <div style={{ borderBottom: '1px solid var(--border-color)', padding: '0 1rem', display: 'flex', gap: '1rem' }}>
                {['code', 'params', 'test', 'logs', 'settings'].map(tab => (
                <button key={tab} onClick={() => setActiveTab(tab)} style={{ padding: '0.75rem 0', borderBottom: activeTab === tab ? '2px solid var(--accent-color)' : '2px solid transparent', color: activeTab === tab ? 'var(--accent-color)' : 'var(--text-secondary)', textTransform: 'capitalize', fontWeight: 500 }}>
                    {tab}
                </button>
                ))}
            </div>
            <div style={{ flex: 1, overflowY: 'auto', padding: '1rem' }}>
                 {activeTab === 'code' && (
                    <div style={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                            <p style={{ color: 'var(--text-secondary)' }}>Service Code ({api.language || 'javascript'})</p>
                            <select 
                                value={api.language || 'javascript'} 
                                onChange={(e) => handleChange('language', e.target.value)}
                                style={{ padding: '0.25rem', borderRadius: '0.25rem', backgroundColor: 'var(--bg-secondary)', color: 'var(--text-primary)', border: '1px solid var(--border-color)', fontSize: '0.75rem' }}
                            >
                                <option value="javascript">JavaScript</option>
                                <option value="python">Python</option>
                            </select>
                        </div>
                        <textarea 
                            value={api.serviceCode || api.code} 
                            onChange={(e) => handleChange('serviceCode', e.target.value)} 
                            style={{ flex: 1, fontFamily: 'monospace', fontSize: '0.875rem', lineHeight: '1.5', padding: '1rem', whiteSpace: 'pre', backgroundColor: '#1e1e1e', color: '#d4d4d4', border: '1px solid var(--border-color)', borderRadius: '0.25rem' }} 
                            spellCheck="false"
                        />
                    </div>
                 )}
                 {activeTab === 'params' && (
                    <div style={{ padding: '1rem', maxWidth: '600px' }}>
                        <h3 style={{ marginBottom: '1rem' }}>Default Parameters & Headers</h3>
                        <KeyValueEditor title="Default Params" items={api.params} onChange={(val) => handleChange('params', val)} />
                        <KeyValueEditor title="Default Headers" items={api.headers} onChange={(val) => handleChange('headers', val)} />
                        
                        <div style={{ marginTop: '1rem' }}>
                            <label style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-secondary)', display: 'block', marginBottom: '0.5rem' }}>Default Body (JSON)</label>
                            <textarea 
                                value={api.body || ''} 
                                onChange={(e) => handleChange('body', e.target.value)}
                                style={{ width: '100%', minHeight: '150px', padding: '0.5rem', fontFamily: 'monospace', fontSize: '0.8rem', background: 'var(--bg-secondary)', border: '1px solid var(--border-color)', color: 'var(--text-primary)', borderRadius: '0.25rem' }} 
                                placeholder="{}"
                            />
                        </div>
                    </div>
                 )}
                  {activeTab === 'test' && (
                    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', gap: '1rem' }}>
                        <div className="premium-card" style={{ padding: '1rem' }}>
                            <h3 style={{ marginBottom: '1rem' }}>Request Override</h3>
                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                                <KeyValueEditor title="Params Override" items={runParams} onChange={setRunParams} />
                                <KeyValueEditor title="Headers Override" items={runHeaders} onChange={setRunHeaders} />
                            </div>
                            <div style={{ marginTop: '1rem' }}>
                                <label style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-secondary)', display: 'block', marginBottom: '0.5rem' }}>Body Override (JSON)</label>
                                <textarea 
                                    value={runBody}
                                    onChange={(e) => setRunBody(e.target.value)}
                                    style={{ width: '100%', minHeight: '100px', padding: '0.5rem', fontFamily: 'monospace', fontSize: '0.8rem', background: 'var(--bg-secondary)', border: '1px solid var(--border-color)', color: 'var(--text-primary)', borderRadius: '0.25rem' }} 
                                />
                            </div>
                        </div>
                        <button className="btn-primary" onClick={handleRun} disabled={loading} style={{ alignSelf: 'flex-start' }}><Play size={16} style={{ marginRight: '0.25rem' }} /> Run Request</button>
                        {response && <div className="premium-card" style={{ padding: '1rem', flex: 1, overflow: 'auto' }}><pre style={{ fontSize: '0.875rem', fontFamily: 'monospace', color: 'var(--text-secondary)' }}>{JSON.stringify(response, null, 2)}</pre></div>}
                    </div>
                 )}
            </div>
          </>
      )}
      
      {protocol === 'websocket' && (
          <>
            <div style={{ padding: '1rem', display: 'flex', gap: '0.5rem' }}>
                <span className="badge" style={{ alignSelf: 'center', backgroundColor: '#fca5a5', color: '#7f1d1d' }}>WS</span>
                <input type="text" value={api.path} onChange={(e) => handleChange('path', e.target.value)} style={{ flex: 1, padding: '0.5rem 1rem', borderRadius: '0.375rem', border: '1px solid var(--border-color)', backgroundColor: 'var(--bg-secondary)', color: 'var(--text-primary)' }} />
            </div>
            <div style={{ borderBottom: '1px solid var(--border-color)', padding: '0 1rem', display: 'flex', gap: '1rem' }}>
                {['code', 'test', 'logs', 'settings'].map(tab => (
                <button key={tab} onClick={() => setActiveTab(tab)} style={{ padding: '0.75rem 0', borderBottom: activeTab === tab ? '2px solid var(--accent-color)' : '2px solid transparent', color: activeTab === tab ? 'var(--accent-color)' : 'var(--text-secondary)', textTransform: 'capitalize', fontWeight: 500 }}>
                    {tab}
                </button>
                ))}
            </div>
            
            <div style={{ flex: 1, overflowY: 'auto', padding: '1rem' }}>
                 {/* CODE TAB */}
                 {activeTab === 'code' && (
                    <div style={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
                        <p style={{ marginBottom: '0.5rem', color: 'var(--text-secondary)' }}>WebSocket Logic (Handle connect, disconnect, message)</p>
                        <textarea value={api.serviceCode} onChange={(e) => handleChange('serviceCode', e.target.value)} style={{ flex: 1, fontFamily: 'monospace', fontSize: '0.875rem', lineHeight: '1.5', padding: '1rem', whiteSpace: 'pre' }} />
                    </div>
                 )}
                 
                 {/* TEST TAB */}
                 {activeTab === 'test' && (
                    <WsTestPanel api={api} logs={wsLogs} setLogs={setWsLogs} />
                 )}
                 
                 {/* LOGS TAB */}
                 {activeTab === 'logs' && (
                      <LogExplorer contextId={db.id} />
                 )}
                 
                 {/* SETTINGS TAB */}
                 {activeTab === 'settings' && (
                    <div className="premium-card" style={{ padding: '1rem' }}>
                        <h3>Configuration</h3>
                        <p style={{ color: 'var(--text-secondary)' }}>WebSocket URL: {api.path}</p>
                        <p style={{ color: 'var(--text-secondary)', marginTop: '0.5rem' }}>Handshake Headers (Coming soon)</p>
                    </div>
                 )}
            </div>
          </>
      )}
      
      {protocol === 'graphql' && (
        <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
            <div style={{ padding: '1rem', display: 'flex', gap: '0.5rem' }}>
                <span className="badge" style={{ alignSelf: 'center', backgroundColor: '#e879f9', color: 'white' }}>POST</span>
                <input type="text" value={api.path} onChange={(e) => handleChange('path', e.target.value)} style={{ flex: 1, padding: '0.5rem 1rem', borderRadius: '0.375rem', border: '1px solid var(--border-color)', backgroundColor: 'var(--bg-secondary)', color: 'var(--text-primary)' }} />
                 <button className="btn-primary" onClick={handleRun} disabled={loading}><Play size={16} /></button>
            </div>
            <div style={{ display: 'flex', flex: 1, borderTop: '1px solid var(--border-color)' }}>
                <div style={{ flex: 1, borderRight: '1px solid var(--border-color)', display: 'flex', flexDirection: 'column' }}>
                     <div style={{ padding: '0.5rem', borderBottom: '1px solid var(--border-color)', fontSize: '0.75rem', fontWeight: 600 }}>QUERY</div>
                     <textarea value={JSON.parse(api.body || '{}').query || ''} onChange={(e) => { const body = JSON.parse(api.body || '{}'); body.query = e.target.value; handleChange('body', JSON.stringify(body, null, 2)); }} placeholder="query { ... }" style={{ flex: 1, padding: '1rem', fontFamily: 'monospace', fontSize: '0.875rem', border: 'none', resize: 'none' }} />
                </div>
                <div style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
                    <div style={{ padding: '0.5rem', borderBottom: '1px solid var(--border-color)', fontSize: '0.75rem', fontWeight: 600 }}>RESPONSE</div>
                    <div style={{ flex: 1, padding: '1rem', overflow: 'auto' }}>
                         {response ? <pre style={{ fontSize: '0.875rem', color: 'var(--text-primary)' }}>{JSON.stringify(response, null, 2)}</pre> : <div style={{ color: 'var(--text-secondary)' }}>Click Play to run query</div>}
                    </div>
                </div>
            </div>
        </div>
      )}

      {!['http', 'websocket', 'graphql'].includes(protocol) && (
          <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column', color: 'var(--text-secondary)' }}>
              <div style={{ padding: '2rem', borderRadius: '50%', backgroundColor: 'var(--bg-tertiary)', marginBottom: '1rem' }}><Cpu size={48} /></div>
              <h3>{protocol.toUpperCase()} Editor</h3>
              <p>Coming Soon</p>
          </div>
      )}
    </div>
  );
};

export default MainArea;
