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
    const { databases, saveDatabase, deleteDatabase, executeDbServiceMethod, logs, dbData } = useApi();
    const [db, setDb] = useState(null);
    const [isDirty, setIsDirty] = useState(false);
    const [activeTab, setActiveTab] = useState('logic'); // logic | data | test | logs | settings
    const [testMethod, setTestMethod] = useState('');
    const [testArgs, setTestArgs] = useState('[]');
    const [response, setResponse] = useState(null);
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        const found = (databases || []).find(d => d.id === dbId);
        if (found) setDb(found);
    }, [databases, dbId]);

    const handleChange = (field, value) => {
        setDb(prev => ({ ...prev, [field]: value }));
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

    if (!db) return <div>Loading...</div>;

    const collections = Object.keys(dbData || {});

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
                {['logic', 'data', 'test', 'logs', 'settings'].map(tab => (
                <button
                    key={tab}
                    onClick={() => setActiveTab(tab)}
                    disabled={tab === 'data' && db.type !== 'mock'}
                    style={{ 
                    padding: '0.75rem 0', 
                    borderBottom: activeTab === tab ? '2px solid var(--accent-color)' : '2px solid transparent',
                    color: activeTab === tab ? 'var(--accent-color)' : (tab === 'data' && db.type !== 'mock' ? 'var(--text-disabled)' : 'var(--text-secondary)'),
                    textTransform: 'capitalize',
                    fontWeight: 500,
                    cursor: (tab === 'data' && db.type !== 'mock') ? 'not-allowed' : 'pointer'
                    }}
                >
                    {tab}
                </button>
                ))}
            </div>
            
            <div style={{ flex: 1, overflowY: 'auto', padding: '1rem' }}>
                {activeTab === 'logic' && (
                    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', height: '100%' }}>
                        <p style={{ marginBottom: '0.5rem', color: 'var(--text-secondary)' }}>
                           ORM Class Definition. 
                           {db.type === 'mock' ? ' `constructor(driver)` receives internal Mock DB.' : ' `constructor(driver)` receives connection for this type.'}
                        </p>
                        <textarea
                            value={db.code}
                            onChange={(e) => handleChange('code', e.target.value)}
                            style={{ flex: 1, fontFamily: 'monospace', fontSize: '0.875rem', lineHeight: '1.5', padding: '1rem', whiteSpace: 'pre' }}
                        />
                    </div>
                )}

                 {activeTab === 'data' && db.type === 'mock' && (
                    <div style={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
                        <h3 style={{ marginBottom: '1rem' }}>Data Explorer</h3>
                        <div style={{ display: 'flex', gap: '1rem', flex: 1, overflow: 'hidden' }}>
                            <div style={{ width: '200px', borderRight: '1px solid var(--border-color)', overflowY: 'auto' }}>
                                <div style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '0.5rem' }}>COLLECTIONS</div>
                                {collections.map(c => (
                                    <div 
                                        key={c} 
                                        style={{ padding: '0.5rem', cursor: 'pointer', borderRadius: '0.25rem', background: 'var(--bg-tertiary)', marginBottom: '0.25rem' }}
                                        onClick={() => setTestMethod(`Collection: ${c}`)} // Hacky way to store selection state locally if we wanted
                                        // But for now, let's just render all of them stacked or use a simplified view
                                    >
                                        {c} ({dbData[c].length})
                                    </div>
                                ))}
                                {collections.length === 0 && <span style={{ color: 'var(--text-secondary)', fontSize: '0.8rem' }}>No collections yet.</span>}
                            </div>
                            <div style={{ flex: 1, overflowY: 'auto' }}>
                                {collections.map(c => (
                                    <div key={c} style={{ marginBottom: '2rem' }}>
                                        <h4 style={{ borderBottom: '1px solid var(--border-color)', paddingBottom: '0.25rem', marginBottom: '0.5rem' }}>{c}</h4>
                                        {dbData[c].map((doc, i) => (
                                            <div key={i} className="premium-card" style={{ padding: '0.5rem', marginBottom: '0.5rem' }}>
                                                <pre style={{ fontSize: '0.75rem', margin: 0, color: 'var(--text-secondary)' }}>{JSON.stringify(doc, null, 2)}</pre>
                                            </div>
                                        ))}
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                )}

                {activeTab === 'test' && (
                  <div style={{ display: 'flex', flexDirection: 'column', height: '100%', gap: '1rem' }}>
                    <div className="premium-card" style={{ padding: '1rem' }}>
                      <h3>Test Method</h3>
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
                    {logs.filter(l => l.apiId === db.id).map(log => (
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
                        <div style={{ marginBottom: '1rem' }}>
                            <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 500 }}>Database Type</label>
                            <select 
                                value={db.type || 'mock'} 
                                onChange={(e) => handleChange('type', e.target.value)}
                                style={{ width: '100%', padding: '0.5rem' }}
                            >
                                <option value="mock">Mock DB (Internal)</option>
                                <option value="postgres">PostgreSQL (Coming Soon)</option>
                                <option value="mongo">MongoDB (Coming Soon)</option>
                            </select>
                            <p style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: '0.5rem' }}>
                                Changing type might require updating your Logic code to use the new driver structure.
                            </p>
                        </div>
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
