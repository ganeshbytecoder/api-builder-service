import { useState } from 'react';
import MainArea from './components/MainArea';
import Sidebar from './components/Sidebar';
import { ApiProvider } from './context/ApiContext';

function App() {
  const [selection, setSelection] = useState({ type: 'api', id: null });

  return (
    <ApiProvider>
      <div style={{ display: 'flex', height: '100vh', width: '100vw', backgroundColor: 'var(--bg-primary)', color: 'var(--text-primary)' }}>
        <Sidebar selection={selection} onSelect={setSelection} />
        <MainArea selection={selection} />
      </div>
    </ApiProvider>
  );
}

export default App;
