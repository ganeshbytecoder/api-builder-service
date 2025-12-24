import { useState } from 'react';
import MainArea from './components/MainArea';
import Sidebar from './components/Sidebar';
import { ApiProvider } from './context/ApiContext';

function App() {
  const [selectedId, setSelectedId] = useState(null);

  return (
    <ApiProvider>
      <div style={{ display: 'flex', height: '100vh', width: '100vw', backgroundColor: 'var(--bg-primary)', color: 'var(--text-primary)' }}>
        <Sidebar selectedId={selectedId} onSelect={setSelectedId} />
        <MainArea selectedId={selectedId} />
      </div>
    </ApiProvider>
  );
}

export default App;
