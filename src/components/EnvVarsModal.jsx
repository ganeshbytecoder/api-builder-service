import { Plus, Trash2, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useApi } from '../context/ApiContext';

const EnvVarsModal = ({ isOpen, onClose }) => {
    const { envVars, saveEnvVar, deleteEnvVar } = useApi();
    const [localVars, setLocalVars] = useState([]);
    const [newKey, setNewKey] = useState('');
    const [newValue, setNewValue] = useState('');

    useEffect(() => {
        if (isOpen) {
            setLocalVars(Object.entries(envVars).map(([key, value]) => ({ key, value })));
        }
    }, [isOpen, envVars]);

    if (!isOpen) return null;

    const handleAdd = () => {
        if (!newKey) return;
        saveEnvVar(newKey, newValue);
        setNewKey('');
        setNewValue('');
    };

    const handleDelete = (key) => {
        deleteEnvVar(key);
    };

    return (
        <div style={{
            position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
            backgroundColor: 'rgba(0,0,0,0.7)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 1000
        }}>
            <div className="premium-card" style={{ width: '500px', maxHeight: '80vh', display: 'flex', flexDirection: 'column', backgroundColor: 'var(--bg-primary)' }}>
                <div style={{ padding: '1rem', borderBottom: '1px solid var(--border-color)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <h3 style={{ margin: 0 }}>Environment Variables</h3>
                    <button onClick={onClose} className="btn-ghost"><X size={20} /></button>
                </div>
                
                <div style={{ padding: '1rem', overflowY: 'auto' }}>
                    <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem', marginBottom: '1rem' }}>
                        Environment variables are accessible in your API code via <code>context.env.KEY</code>.
                        They are stored in localStorage.
                    </p>

                    <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1rem', paddingBottom: '1rem', borderBottom: '1px solid var(--border-color)' }}>
                        <input 
                            placeholder="KEY" 
                            value={newKey}
                            onChange={e => setNewKey(e.target.value.toUpperCase())}
                            style={{ flex: 1, padding: '0.5rem', borderRadius: '0.25rem', border: '1px solid var(--border-color)', background: 'var(--bg-secondary)', color: 'var(--text-primary)' }}
                        />
                        <input 
                            placeholder="VALUE" 
                            value={newValue}
                            onChange={e => setNewValue(e.target.value)}
                            style={{ flex: 1, padding: '0.5rem', borderRadius: '0.25rem', border: '1px solid var(--border-color)', background: 'var(--bg-secondary)', color: 'var(--text-primary)' }}
                        />
                        <button className="btn-primary" onClick={handleAdd} disabled={!newKey}>
                            <Plus size={16} />
                        </button>
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                        {localVars.length === 0 && <p style={{ textAlign: 'center', color: 'var(--text-secondary)' }}>No variables defined.</p>}
                        {localVars.map(({ key, value }) => (
                            <div key={key} style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', padding: '0.5rem', borderRadius: '0.25rem', backgroundColor: 'var(--bg-tertiary)' }}>
                                <div style={{ flex: 1, fontWeight: 600, color: 'var(--accent-color)' }}>{key}</div>
                                <div style={{ flex: 1, fontFamily: 'monospace', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{value}</div>
                                <button className="btn-ghost" onClick={() => handleDelete(key)} style={{ color: 'var(--error)' }}>
                                    <Trash2 size={16} />
                                </button>
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default EnvVarsModal;
