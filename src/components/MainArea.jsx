import { Play, Save, Settings, Trash2 } from 'lucide-react';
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
                  <div>
                    <h3>Activity Logs</h3>
                    {logs.filter(l => l.apiId === util.id).map(log => (
                      <div key={log.id} style={{ borderBottom: '1px solid var(--border-color)', padding: '0.5rem 0' }}>
                         <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                           <span className={`badge badge-${log.type === 'error' ? 'delete' : log.type === 'success' ? 'post' : 'get'}`}>{log.type}</span>
                           <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>{new Date(log.timestamp).toLocaleTimeString()}</span>
                         </div>
                         <p style={{ marginTop: '0.25rem' }}>{log.message}</p>
                         {log.details && <pre style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: '0.25rem' }}>{JSON.stringify(log.details)}</pre>}
                      </div>
                    ))}
                  </div>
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
  const [activeTab, setActiveTab] = useState('test');
  const [api, setApi] = useState(null);
  const [isDirty, setIsDirty] = useState(false);
  const [response, setResponse] = useState(null);
  const [loading, setLoading] = useState(false);

  // Sync with global state
  useEffect(() => {
    const found = apis.find(a => a.id === apiId);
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

  const handleTest = async () => {
    setLoading(true);
    const res = await executeApi(api.id, {
      // For now, empty or default test params. 
      // Ideally we'd have a UI to input headers/body for testing.
    });
    setResponse(res);
    setLoading(false);
  };

  if (!api) return <div>Loading...</div>;

  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden' }}>
      {/* Header */}
      <div style={{ padding: '1rem', borderBottom: '1px solid var(--border-color)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ flex: 1 }}>
          <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '0.5rem' }}>
             <select 
               value={api.method} 
               onChange={(e) => handleChange('method', e.target.value)}
               style={{ width: '100px', fontWeight: 'bold' }}
             >
               <option value="GET">GET</option>
               <option value="POST">POST</option>
               <option value="PUT">PUT</option>
               <option value="DELETE">DELETE</option>
             </select>
             <input 
               type="text" 
               value={api.path} 
               onChange={(e) => handleChange('path', e.target.value)}
               style={{ flex: 1, fontFamily: 'monospace' }} 
             />
          </div>
          <input 
             type="text" 
             value={api.name} 
             onChange={(e) => handleChange('name', e.target.value)}
             style={{ background: 'transparent', border: 'none', fontSize: '1.25rem', fontWeight: 'bold', width: '100%', padding: 0 }} 
           />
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

      {/* Tabs */}
      <div style={{ borderBottom: '1px solid var(--border-color)', padding: '0 1rem', display: 'flex', gap: '1rem' }}>
        {['test', 'code', 'logs', 'settings'].map(tab => (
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

      {/* Content */}
      <div style={{ flex: 1, overflowY: 'auto', padding: '1rem' }}>
        {activeTab === 'test' && (
          <div style={{ display: 'flex', flexDirection: 'column', height: '100%', gap: '1rem' }}>
            <div className="premium-card" style={{ padding: '1rem' }}>
              <h3>Request Data</h3>
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem' }}>Body and Headers would be configured here.</p>
            </div>
            <button className="btn-primary" onClick={handleTest} disabled={loading} style={{ alignSelf: 'flex-start' }}>
              <Play size={16} style={{ marginRight: '0.25rem' }} /> {loading ? 'Running...' : 'Send Request'}
            </button>
            {response && (
              <div className="premium-card" style={{ padding: '1rem', flex: 1, overflow: 'auto' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                   <h4>Response</h4>
                   <span className={`badge ${response.error ? 'badge-delete' : 'badge-post'}`}>
                     {response.status || (response.error ? 'ERR' : '200')}
                   </span>
                </div>
                <pre style={{ fontSize: '0.875rem', fontFamily: 'monospace', color: 'var(--text-secondary)' }}>
                  {JSON.stringify(response, null, 2)}
                </pre>
              </div>
            )}
          </div>
        )}

        {activeTab === 'code' && (
           <div style={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
             <p style={{ marginBottom: '0.5rem', color: 'var(--text-secondary)' }}>Service Function (Node.js/JS style)</p>
             <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '0.5rem' }}>
               <div className="badge" style={{ background: 'var(--bg-tertiary)', color: 'var(--text-primary)' }}>
                  Utils: {`utils.fnName()`}
               </div>
               <div className="badge" style={{ background: 'var(--bg-tertiary)', color: 'var(--text-primary)' }}>
                  Models: {`new models.Name()`}
               </div>
               <div className="badge" style={{ background: 'var(--bg-tertiary)', color: 'var(--text-primary)' }}>
                  DB: {`dbs.ServiceName.method()`}
               </div>
             </div>
             <textarea
               value={api.serviceCode}
               onChange={(e) => handleChange('serviceCode', e.target.value)}
               style={{ flex: 1, fontFamily: 'monospace', fontSize: '0.875rem', lineHeight: '1.5', padding: '1rem', whiteSpace: 'pre' }}
             />
           </div>
        )}

        {activeTab === 'logs' && (
          <div>
            <h3>Activity Logs</h3>
            {logs.filter(l => l.apiId === api.id).map(log => (
              <div key={log.id} style={{ borderBottom: '1px solid var(--border-color)', padding: '0.5rem 0' }}>
                 <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                   <span className={`badge badge-${log.type === 'error' ? 'delete' : log.type === 'success' ? 'post' : 'get'}`}>{log.type}</span>
                   <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>{new Date(log.timestamp).toLocaleTimeString()}</span>
                 </div>
                 <p style={{ marginTop: '0.25rem' }}>{log.message}</p>
                 {log.details && <pre style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: '0.25rem' }}>{JSON.stringify(log.details)}</pre>}
              </div>
            ))}
          </div>
        )}
        
        {activeTab === 'settings' && (
          <div className="premium-card" style={{ padding: '1rem' }}>
             <h3>Configuration</h3>
             <label style={{ display: 'block', marginTop: '1rem' }}>Description</label>
             <textarea 
               value={api.description}
               onChange={(e) => handleChange('description', e.target.value)}
               style={{ width: '100%', marginTop: '0.5rem' }}
               rows={4}
             />
          </div>
        )}
      </div>
    </div>
  );
};

export default MainArea;
